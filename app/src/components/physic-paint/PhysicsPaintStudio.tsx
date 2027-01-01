import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { effect, signal, useComputed, useSignal, type ReadonlySignal } from '@preact/signals';
import type { CompletedPaintMutation, PaintHistoryAvailability, RotoEditableState } from './types/paintCore';
import { derivePaperSeed, type BlendMode, type DocumentSoundClip, type EfxPaintDocument, type FrameLoopClipRepeat, type FrameLoopClipScale, type PaintDocumentLight, type PaintDocumentSolidTuning, type PhotoReferenceTransform } from '../../efx-paint/document/efxPaintDocument';
import type { SoundBandGesturePatch } from './view/soundBandGeometry';
import { PHYSIC_PAINT_MAX_APPLY_FRAMES } from '../../types/physicPaint';
import type { PhysicPaintApplyResult, PhysicPaintAudioAssetRef, PhysicPaintLaunchContext, PhysicPaintRotoBackgroundMetadata, PhysicPaintRotoCacheFrame, PhysicPaintRotoPlaybackSettings, RailSetDeleteMember } from '../../types/physicPaint';
import type { MceImageRef } from '../../types/project';
import type { MissingRotoFrameDrawInstruction } from '../../lib/rotoFrameDraw';
import { physicPaintRotoPhysicalOperationLeaseVersion, physicPaintStore, physicPaintVersion, rotoPhysicalRevision, resolveContentToken, hydrateBackgroundSourceImagesFromLibrary, hydrateReferenceSourceImagesFromLibrary, prefetchNeighborFrames, renderRevealTailFrames, type PhysicPaintRotoPhysicalOperationLeaseToken } from '../../stores/physicPaintStore';
import {
  _setEfxPaintRevealScriptLoader,
  _setEfxPaintTrackScriptDeleteCallback,
  addBackgroundClip,
  addTrack,
  commitDeleteTrack,
  createRevealRail,
  duplicateTrack,
  efxPaintVersion,
  getDocument as getEfxPaintDocument,
  renameTrack,
  reorderTrack,
  requestDeleteTrack,
  serializeRuntimeIntoDocument,
  setActiveTrackId,
  setBackgroundClipRepeat,
  setBackgroundClipScale,
  setBackgroundClipSource,
  setBackgroundFallback,
  setDocumentLight,
  setDocumentSolidTuning,
  setPhotoReferenceSource,
  setPhotoReferenceVisible,
  setPhotoReferenceOpacity,
  setPhotoReferenceTransformLocked,
  setPhotoReferenceTransform,
  setPhotoReferenceBlendMode,
  setPhotoReferenceReliefDepth,
  setPhotoReferenceHue,
  setPhotoReferenceSaturation,
  setPhotoReferenceContrast,
  setPhotoReferenceExposure,
  setBackgroundTransformLocked,
  patchDocumentSound,
  addDocumentSound,
  clearPhotoReference,
  setTrackBlend,
  setTrackOpacity,
  setTrackVisible,
  deleteBackgroundClip,
  type BackgroundEditDescriptor,
  type TrackMutationResult,
} from '../../stores/efxPaintStore';
import { buildPhysicPaintRotoPhysicalRevision, PHYSIC_PAINT_ROTO_INTERPOLATION_DISABLED, PHYSIC_PAINT_ROTO_LOOP_CLIPS_EMPTY, requirePhysicPaintRotoInlineBytes, type PhysicPaintRotoInterpolationState, type PhysicPaintRotoLoopClip, type PhysicPaintRotoPhysicalDocument, type PhysicPaintRotoRealKeyRecord } from './roto/physicsPaintRotoPhysicalModel';
import { PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY } from './roto/railMotionModel';
import { resolvePhysicPaintTrackVisibility } from '../../lib/previewRenderer';
import { isEfxPaintTrackMotionIdentity } from '../../efx-paint/compositor/efxPaintCompositor';
import { collectDiscardableRotoGroupOwnedFrames, rebuildRotoPhysicalOwnership } from './roto/rotoPhysicalOwnership';
import { selectAllRotoKeyIds, collapseRotoKeySelection, toggleRotoKeySelection, extendRotoKeySelectionRange, resolvePostAcceptanceRotoStudioSelection } from './roto/physicsPaintRotoMultiSelection';
import {
  extendPhysicsPaintRotoSpacingProxyRange,
  reconcilePhysicsPaintRotoLoopClipSelection,
  reconcilePhysicsPaintRotoSpacingSelection,
  selectPhysicsPaintRotoSpacingProxyPlain,
  togglePhysicsPaintRotoSpacingProxy,
  updatePhysicsPaintRotoLoopClipSelection,
  type PhysicsPaintRotoSpacingProxy,
  type PhysicsPaintRotoSpacingSelection,
  type PhysicsPaintRotoSpacingSelectionGesture,
} from './roto/physicsPaintRotoSpacingSelection';
import {
  clearRailSetSnapshots,
  deriveEffectiveRailSetMembers,
  deriveRailSetOrder,
  reconcileRailSetSelection,
  recordRailSetSnapshot,
  resolveRailSetPostAcceptance,
  seedRailSetSelection,
  updatePhysicsPaintRotoRailSetSelection,
  type RailSetIdentity,
  type RailSetSelectionState,
} from './roto/physicsPaintRotoRailSetSelection';
import { resolvePhysicPaintRotoRailKeyInsertTarget, type PhysicPaintRailSetMoveMember } from './roto/physicsPaintRotoPhysicalResolver';
import { deriveRotoSelectionPlaybackWindow, type RotoSelectionPlaybackWindow } from './roto/physicsPaintRotoSelectionPlaybackWindow';
import { paintStore } from '../../stores/paintStore';
import { classifyLoopClipRailKind, clampOnionCount, type PhysicsPaintOnionState } from './view/physicsPaintWorkflowPresentation';
import { applyAquarelleEventsToKey, bakeAquarelleEventsToFrame, mapRevealRailRejectionReason, type AquarelleApplyDiagnostics, type PhysicPaintRotoStackSheet, type RotoPlayScriptRevealRunRenderInput } from './roto/physicsPaintRotoPlayScriptController';
import type { RailKeyScriptResult } from './roto/physicsPaintRotoRailKeyScripts';
import type { RotoPaintScript } from './roto/physicsPaintRotoScriptClipboard';
import { PhysicsPaintStudioView } from './view/PhysicsPaintStudioView';
import { resolveReferencePaintPresentation, type ReferenceDecodeStatus } from './view/referencePaintPresentation';
import { computeReferenceAutoFitScale } from './view/physicsPaintReferenceAutoFit';
import type { EfxPaintProgramMonitorMissingSummary } from './view/PhysicsPaintProgramMonitor';
import {
  openRailMotionExpansion,
  railMotionExpandedSelection,
  readTrackRailMotionFacts,
  resolveMotionRecordForRail,
  resolveSelectedRailMotionId,
  type TrackRowRailSelection,
} from './view/PhysicsPaintTrackRow';
import {
  exitRailMotionEditing,
  railMotionLastSelectedChannel,
  railMotionSelectedChannel,
  selectRailMotionChannel,
} from './view/railMotionEditingMode';
import {
  RAIL_MOTION_DISPLAY_LANE_ORDER,
  resolveMotionChannelPresence,
} from './view/TimelineMotionChannels';
import { findAdjacentRealKeyFrame } from './view/physicsPaintStudioKeyboard';
import { aquarelleActiveTool, aquarelleBrushForActiveTool, selectAquarellePaintTool } from './view/aquarelleRecordState';
import {
  disarmAquarellePicker,
  isAquarellePickerArmed,
  sampleAquarelleStackColor,
  sampleAquarelleStackColorGrid,
  toggleAquarellePickerLatched,
} from './view/aquarelleColorPicker';
import { aquarelleAutoColorEnabled, aquarelleAutoColorGridPx, aquarelleAutoColorResamplePx, aquarelleAutoColorSource, aquarelleColorMode, aquarelleDabBrushEnabled, aquarellePhotoRevealEnabled, autoColorResampleDue, cycleAquarelleColorMode, deactivateAquarelleAutoColorForManualPick, lerpAutoColorHex } from './view/aquarelleAutoColor';
import { useAquarelleColorPicker } from './hooks/useAquarelleColorPicker';
import { useAquarellePhotoPeek } from './hooks/useAquarellePhotoPeek';
import { createPhotoPickSampler, createPlacementPickSampler } from './view/aquarellePhotoPick';
import { autoColorPhotoSourceAvailable, effectiveAutoColorSource, photoRevealFollowOpacityPercent, resolvePhotoReferencePlacementAt } from './view/aquarellePhotoSource';
import {
  DOCUMENT_PHOTO_DESIGNATION,
  aquarellePhotoDesignation,
  clearAquarellePhotoDesignation,
  designateAquarellePhoto,
  getColourReferencePhotoEvent,
  listPhotoObjectRows,
} from './view/aquarellePhotoDesignation';
import { isSoloArmed } from './view/physicsPaintSoloArm';
import { aquarelleWaterAvailable } from './view/aquarelleWetPaintGate';
import * as vectorPathSession from './view/vectorPathSession';
import { registerPaintedCurveEntrance } from './view/vectorPathLatches';
import { fitVectorPathAnchors } from './view/vectorPathFit';
import { simplifyVectorPathAnchors } from './view/vectorPathSimplify';
import { DEFAULT_VECTOR_PATH_CURVE_MODE, anchorColorCommitIsNoOp, buildAnchorColorCommit, buildAnchorCornerCommit, buildAnchorWidthCommit } from './view/vectorPathHandles';
import type { RotoPhysicalEditAcceptedOutput, RotoPhysicalEditSnapshot } from './roto/rotoCoordinatorPorts';
import { createPaintMutationLedger } from './engine/paintMutationLedger';
import { getRotoPort } from './roto/paintMutationRotoPort';
import type { AquarelleEnginePort } from './engine/aquarelleEnginePort';
// LIVE-SEED (2026-11-21): the live sheet HOLDS the committed script (seeded by
// replay), so the ordinary capture must stop re-merging the cached base.
import { aquarelleSheetSeeded, STUDIO_PAPER_TO_PRESET } from './engine/AquarelleCanvasLayer';
// 261222-fhh UAT: the paper-fond alignment verdict reads the procedural arm's
// predicate and the shared grain-scale normalizer.
import { isProceduralPaperTexture, normalizeGrainScale } from '../../lib/projectPaperRaster';
import { withAquarelleReplayGrid } from './roto/aquarelleReplayGrid';
import { disarmPushTool, isPushCommitInFlight } from './view/physicsPaintPushArmedTool';
import { disarmSolo } from './view/physicsPaintSoloArm';
import { usePhysicsPaintStudioKeyboard } from './hooks/usePhysicsPaintStudioKeyboard';
import { createIdentityMemo, usePhysicsPaintStudioViewModel } from './hooks/usePhysicsPaintStudioViewModel';
import { useRotoTimelineActions, type RotoGroupLifecycleDeleteTarget, type RotoKeyRailSelection } from './hooks/useRotoTimelineActions';
import { useRotoTimelineModel } from './hooks/useRotoTimelineModel';
import { selectRealCachedRotoSourceFrameNumbers } from './roto/rotoTimelineSelectors';
import { useRotoNavigationCoordinator } from './hooks/useRotoNavigationCoordinator';
import { getFrameBlobUrl } from './hooks/useRotoReferenceController';
import { recordsAsRuntimeFramesToleratingReferences, resolveRotoCompletedGroupPaintTarget, resolveRotoLivePixelIdentityKey, useRotoFramePersistenceCoordinator } from './hooks/useRotoFramePersistenceCoordinator';
import { classifyPhysicPaintRotoGroupFrameTarget, resolvePhysicPaintRotoGroupSourceKeyIdAtOffset } from './roto/physicsPaintRotoGroupLifecycle';
import { composeRotoScriptRebakeFrame } from './roto/physicsPaintRotoScriptRebake';
import { getCarriedRotoPhysical } from './roto/rotoLaunchHydration';
import { useRotoFrameEditingController, type RotoFrameTruth } from './hooks/useRotoFrameEditingController';
import { useRotoPhysicalEditCoordinator, type RotoGroupFramePaintExecuteInput, type RotoGroupLifecycleDeleteExecuteInput, type RotoPhysicalEditCoordinatorExecuteInput, type RotoRailSetDeleteExecuteInput, type RotoRailSetPasteExecuteInput } from './hooks/useRotoPhysicalEditCoordinator';
import { DEFAULT_PHYSICS_PAINT_CANVAS_HEIGHT, DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH, getPhysicsPaintWorkingSize } from './engine/physicsPaintCanvasSizing';
import { usePhysicsPaintEngineLifecycle } from './engine/usePhysicsPaintEngineLifecycle';
import { usePhysicsPaintEngineActions } from './engine/usePhysicsPaintEngineActions';
import { aquarelleEnginePixelDeltaToUv, aquarelleEnginePixelToUv, aquarelleStrokeToPaintStroke } from './engine/aquarelleStrokeBridge';
import { useRotoBackgroundMetadataSync } from './hooks/useRotoBackgroundMetadataSync';
import { getOnionFrameOpacity, projectRotoOnionPreviewFrames } from './roto/rotoOnionPreview';
import { selectPhysicsPaintMissingConditions, selectRotoPlaybackAvailable } from './view/physicsPaintStudioSelectors';
import { projectPhysicsPaintLoopClipPresentation } from './view/physicsPaintLoopClipPresentation';
import { deriveKeyRailSegments, projectSelectedKeyRailInspector } from './view/physicsPaintKeyRailPresentation';
// 59-16: the numeric Motion inspector projection. A second named import keeps
// the 58-05 authority pin's exact import line intact (no test outside this
// plan's file list is modified).
import type { KeyRailSegment } from './view/physicsPaintKeyRailPresentation';
import { applyBackgroundFallbackToSettings, backgroundModeToFallback, buildRotoBackgroundMetadata, lightSignature, makeInitialPhysicsPaintStudioSettings, solidTuningRenderSignature, solidTuningSignature, type PhysicsPaintStudioSettings, type StudioBackgroundMode } from './engine/physicsPaintStudioSettings';
import { coalesceLightGesture, coalesceTuningGesture } from './engine/documentLightGesture';
import { createSingleFlightRelight, lightChangeNeedsRelight, tuningChangeNeedsRelight, type SingleFlightRelight } from './engine/committedFrameRelight';
import { parsePhysicsPaintLaunchContext } from './bridge/physicsPaintLaunchContext';
import { createPhysicPaintThumbnailNativeEncoder, sendEfxPaintDocumentSync, sendPhysicPaintApplyPayload, sendPhysicPaintAudioOwnership, sendPhysicPaintFrameSyncMessage, writeEfxPaintSessionDocumentCheckpoint } from './bridge/physicsPaintBridgeTransport';
import { createDocumentSyncPushDecision, createDocumentSyncPushGuard, type DocumentSyncPushGuard } from './bridge/documentSyncPushGuard';
import { interactionIdle, readInteractionIdle, readLastInteractionAt } from './bridge/gestureIdleScheduler';
import { installPhysicPaintFlushRequestListener } from '../../lib/physicPaintFlush';
import { PHYSIC_PAINT_DRAFT_HEARTBEAT_MS, publishStudioDraftMode } from '../../lib/physicPaintDraftMode';
import { createFlushPipeline, type FlushStep, type FlushPipeline } from './pilot/flushPipeline';
import { efxPaintAudioOwnership } from './audio/efxPaintAudioOwnership';
import { efxPaintAudioMonitor } from './audio/efxPaintAudioMonitor';
import { audioPreviewEnabled, setAudioPreviewEnabled } from './audio/efxPaintAudioPreviewStore';
import { buildBlankRotoFrame, type RenderedFramePayload } from './roto/rotoCanvasFrames';
import { resolvePreviousRealKeyBase } from './roto/physicsPaintRotoPreviousKeyBase';
import { detectPhysicsPaintBridgeMode, usePhysicsPaintBridgeMode, usePhysicsPaintCloseFlush } from './bridge/usePhysicsPaintParentBridge';
import { useStudioPaintActivityPublisher } from './bridge/useStudioPaintActivityPublisher';
import { usePhysicsPaintLaunchIntegration } from './hooks/usePhysicsPaintLaunchIntegration';
import { usePhysicsPaintApplyResultController } from './hooks/usePhysicsPaintApplyResultController';
import { recordPhysicsPaintPerformance, recordPhysicsPaintPerformanceCounter } from './performance/physicsPaintPerformanceTrace';
import { captureMoveProvenanceNow } from './performance/moveProvenanceCapture';
import {
  recordAquarelleAlphaProof,
  recordAquarelleRenderSplitEvent,
  summarizePhysicPaintRotoGroupFrameTarget,
  summarizeRenderedFrame,
} from './performance/aquarelleRenderSplitCapture';
import {
  readStudioScriptMemorySnapshot,
  type StudioScriptMemoryKeyRail,
  type StudioScriptMemoryRailContext,
  type StudioScriptMemorySectionPorts,
} from './performance/studioScriptMemoryGauge';
import { isRotoSessionCopiedRailSet } from './roto/physicsPaintRotoSession';
import {
  buildRotoRailSetOperationResult,
  type RotoRailSetCopyPayload,
  type RotoRailSetCopyPlacementMode,
  type RotoRailSetOperationResultMember,
  type RotoRailSetPasteIdentity,
} from './roto/physicsPaintRotoRailSetCopy';
import { usePhysicsPaintWorkflowIntegration } from './hooks/usePhysicsPaintWorkflowIntegration';
import { useRotoPlaybackSettingsController } from './hooks/useRotoPlaybackSettingsController';
import { useRotoScriptClipboardController } from './hooks/useRotoScriptClipboardController';
import { type RotoScriptPasteAquarelleScriptPort, type RotoScriptPhysicalTarget, type RotoScriptSourceSnapshot } from './roto/physicsPaintRotoScriptClipboard';
import { copyAquarelleScriptToFrame, runRotoDuplicateWithScript, waitForRotoDuplicateSourceFrame } from './roto/physicsPaintRotoDuplicateScript';
import { ROTO_SCRIPT_COPY_MULTI_KEY_REFUSAL, runRotoCutWithScript } from './roto/physicsPaintRotoScriptClipboardActions';
import { buildRotoScriptApplyRefusalMessage } from './roto/physicsPaintRotoScriptApplyRefusal';
import { buildReplayProposal, snapshotRevision, useRotoPhysicalEditHistory } from './hooks/useRotoPhysicalEditHistory';
import { useRotoScriptLibraryController } from './hooks/useRotoScriptLibraryController';
import { createRotoNavigationGeneration, createRotoUiFlushScheduler } from './hooks/rotoUiFlushScheduler';
import { useRotoPlayScriptController } from './hooks/useRotoPlayScriptController';
import { useBackgroundAssetPickerController } from './view/BackgroundAssetPickerView';
import { buildDuplicatedSoundClip, usePhysicsPaintAudioController, type PhysicsPaintAudioController } from './view/physicsPaintAudioController';
import { getTimelineViewportFrames, resolveRailIdentityForSelectedKey } from './view/PhysicsPaintWorkflowStrip';
import {
  admitsWithheldClose,
  createStudioScriptSnapshotController,
  type StudioScriptSnapshotController,
} from './snapshot/studioScriptSnapshotController';
// quick-261023-ors Task 3: the committed rail delete cascades to that rail's
// persisted snapshot on BOTH legs (package + cache).
import { createStudioScriptSnapshotTrackDelete } from './snapshot/studioScriptSnapshotTrackDelete';
import type { StudioScriptSnapshotIdentity } from './performance/studioScriptSnapshotCodec';
import type { AudioSectionPorts } from './view/PhysicsPaintAudioListSection';
import { AUDIO_IMPORT_CTA } from './view/PhysicsPaintAudioModalView';
// 52.5-01b: the Document sound import flow reuses the EXISTING decode/peaks
// machinery (D-04 — no new decode path): assetUrl fetch → audioEngine.decode →
// audioPeaksCache (the task-3 stain reads peaks keyed by sourceId).
import {
  assetUrl,
  ipcStudioScriptSnapshotDelete,
  ipcStudioScriptSnapshotRead,
  ipcStudioScriptSnapshotWrite,
} from '../../lib/ipc';
import { isSoundSourceMissing, collectMissingSoundSourcePaths } from '../../lib/documentSoundMissing';
import { audioEngine } from '../../lib/audioEngine';
import { computeWaveformPeaks } from '../../lib/audioWaveform';
import { audioPeaksCache } from '../../lib/audioPeaksCache';
import { getPlayScriptDialogDefaults, setPlayScriptDialogDefaults } from '../../lib/appConfig';
import type { PlayScriptDialogDefaults } from '../../lib/playScriptDialogDefaults';
import { efxPaintDocumentAudioStore } from './audio/efxPaintDocumentAudioStore';
import { encodeSourceBytesForDocumentSync, registerPhysicPaintStudioLaunchAuthority, requestImageImport, requestImageLibrary, requestImageLibraryRemove, requestPhysicPaintProjectContext } from '../../lib/physicPaintBridge';
import { cancelDecalConversion, cancelDecalConversionInBatch, finishDecalConversionBatch, registerDecalConversionBatch, subscribeDecalConversionProgress } from '../../lib/decalConversion';
import { sortImagesByOriginalFilename } from '../../efx-paint/utils/naturalFilenameSort';
import { imageStore } from '../../stores/imageStore';
import { open as openNativeImageDialog } from '@tauri-apps/plugin-dialog';
import { createRotoScriptThumbnail } from './roto/physicsPaintRotoScriptThumbnail';
import { activeModule } from '../shared/activeModule';
import { clearFrameScriptOwner, lockedModuleForOwner, setFrameScriptOwner } from '../shared/frameModuleLock';
import { resolveFrameScriptOwner, type FrameScriptCell } from './view/frameScriptOwnership';
// quick-261101-f5v: the rail run's summary copy (the rail's own presentation
// matrix lives in the strip, next to the key matrix).
import { formatRasterRailRunCopy, type RasterRailTarget } from './view/rasterKeyPresentation';
import {
  allocateAquarelleStrokeClone,
  anchorUnownedAquarelleStrokesForFrame,
  applyAquarelleBrushDefaults,
  aquarelleScriptRecordingEnabled,
  aquarellePhotoTipsAvailable,
  aquarelleSelectedTipId,
  aquarelleStrokesRevision,
  bumpAquarelleStrokesRevision,
  clearAquarelleStrokeClone,
  deleteAquarelleStrokesFromScript,
  aquarelleRecordClock,
  aquarelleSolidTuning,
  setAquarelleSolidTuning,
  emitAquarelleDry,
  getAquarelleEventsForFrame,
  getAquarellePhotoEventsForFrame,
  getAquarelleStrokeKeyAnchors,
  getRecordedAquarellePayloadTimeline,
  getRecordedAquarellePhotoEvents,
  getRecordedAquarelleStroke,
  hasAquarellePaintScriptForFrame,
  hasAquarelleScriptForFrame,
  purgeAllAquarelleKeyScripts,
  purgeAquarelleFrameScript,
  pushAquarelleColorStop,
  pushAquarelleLivePigment,
  pushAquarellePhotoTipSource,
  recordAquarellePhotoPlacement,
  recordAquarelleStroke,
  recordAquarelleStrokeWhenEnabled,
  registerAquarelleBrushDefaultsColorSink,
  remapAquarelleScriptsForRecords,
  removeAquarellePhotoPlacement,
  resetAquarelleRecordState,
  resetAquarelleScriptRecording,
  restoreAquarellePhotoPlacement,
  setAquarelleLiveSampleColor,
  setAquarelleParam,
  setAquarelleScriptRecordingEnabled,
  setAquarelleStrokeDiffusionFrames,
  setAquarelleWorkingHeight,
  setAquarelleWorkingWidth,
} from './view/aquarelleRecordState';
import { recoverAquarelleDurableBase } from './roto/aquarelleBaseRecovery';
// 261031-qps (Quick B): the ONE durable-base authority every script path
// resolves through (prepare/publish, raster-key edits, stacking, reveal).
import {
  SCRIPT_BASE_UNKNOWN_REASON,
  resolveScriptBase,
  type ScriptBaseEntry,
  type ScriptBaseLookup,
  type ScriptBaseResolution,
} from './roto/aquarelleScriptBaseAuthority';
// 261029-lsr: the ONE script-replay orchestration (invalidate -> durable base ->
// prepare -> restore -> reset -> rebake -> notify -> owner publish).
import {
  runAquarelleScriptReplay,
  type AquarelleReplayDirection,
  type AquarelleReplayStep,
} from './roto/aquarelleScriptReplay';
import {
  aquarelleScriptStrokeEditionPort,
  aquarelleSelectMode,
  aquarelleStrokesOnFrame,
  beginAquarelleAppearanceEdit,
  beginAquarelleCloneEdit,
  type AquarelleCloneEdit,
  beginAquarelleCurveModeEdit,
  beginAquarelleDeleteEdit,
  beginAquarelleMoveEdit,
  beginAquarellePaintSeedRerollEdit,
  beginAquarellePathEdit,
  beginAquarellePlaceEdit,
  beginAquarelleReorderEdit,
  beginAquarelleScriptPasteEdit,
  beginAquarelleStrokeUndoEdit,
  beginAquarelleTransformEdit,
  beginAquarelleVisibilityEdit,
  aquarelleScriptEditInFlightRevision,
  cycleAquarelleStrokeTypeFilter,
  isAquarelleDeleteInFlight,
  isAquarelleScriptEditInFlight,
  listAquarelleStrokeSelectionIds,
  listSelectableAquarelleStrokes,
  readAquarelleStrokeAppearance,
  reanchorAquarelleEditFromLiveContent,
  reanchorAquarelleEditRevision,
  restoreAquarelleEditSnapshot,
  restoreAquarelleSnapshotRaw,
  rollbackAquarelleScriptPasteEdit,
  setAquarelleDeleteInFlight,
  setAquarelleScriptEditInFlight,
  setAquarelleSelectionEditPort,
  setAquarelleSelectMode,
  setAquarelleStrokeSelection,
  setAquarelleStrokeTypeFilter,
  toggleAquarelleSelectMode,
} from './view/aquarelleStrokeSelection';
import {
  DRAFT_SETTLE_BUSY_MESSAGE,
  deleteSelectedScriptStroke,
  draftMode,
  draftPixelsDirty,
  scriptSelectedStrokeIds,
  setDraftMode,
  setDraftPixelsDirty,
  setScriptStrokeEditionPorts,
  type ScriptStrokeTransform,
} from './view/scriptStrokeEdition';
import {
  isStudioOperationInFlight,
  notifyCaptureInFlightChanged,
} from './view/studioOperationLatch';
import {
  VECTOR_PATH_SCRIPT_OFF_MESSAGE,
  isVectorAquarelleStroke,
  resolveVectorCommitRoute,
  runAquarelleScriptRebake,
} from './view/aquarelleVectorPathCommit';
import {
  AQUARELLE_FLUSH_SETTLING_MESSAGE,
  waitForAquarelleScriptEditSettled,
} from './view/aquarelleFlushGate';
import {
  ANCHOR_COLOR_COMMIT_REFUSED_MESSAGE,
  PATH_EDIT_DEGENERATE_DISABLED_REASON,
  admitsPathEditWrite,
  resolveAnchorWidthTarget,
  resolvePaintedCurveEligibility,
  type CurveEntryState,
  type ScriptStrokeAppearancePatch,
  type StrokeSettingsDialogBundle,
} from './view/strokeSettingsModel';
import { DEFAULT_SOLID_TUNING, isDabBrushResponseId, type AquarelleStroke, type AquarelleStrokePayload, type SheetSnapshot } from '@efxlab/efx-watercolor';
import type { AquarelleStrokeFrameAnchor } from '@efxlab/efx-watercolor/bake';
import { isAquarelleDryEvent, isAquarellePhotoEvent, isAquarellePaintTool, normaliseAquarelleAnchors, toStudioStroke, type AquarelleAnchor, type AquarellePayloadEvent, type AquarelleTool } from '@efxlab/efx-watercolor/payload';
import { anchorsEqual } from '@efxlab/efx-watercolor/payload';
import type { AquarelleCurveMode } from '@efxlab/efx-watercolor/payload';
import { collectLiftDabs, liftShapeForStroke, punchTransmittanceBytes, type LiftDab } from './roto/aquarelleLiftErase';
import { AQUARELLE_PLACEHOLDER_MAX_BYTES, hasUsableFrameBytes } from './roto/aquarelleFrameBytes';
import {
  beginAquarelleLiftPreview,
  endAquarelleLiftPreview,
  pushAquarelleLiftPreviewDab,
  revertAquarelleLiftPreview,
} from './roto/aquarelleLiftPreview';
import {
  AQUARELLE_CAPTURE_INK_UNMEASURABLE,
  AQUARELLE_CAPTURE_SAMPLE_SIZE,
  AQUARELLE_MIN_CAPTURE_INK,
  AQUARELLE_MIN_CAPTURE_LOCAL_INK,
  AQUARELLE_MIN_CAPTURE_PIGMENT_INK,
  measureAquarelleCaptureInk,
  passesAquarelleCaptureInkGate,
  type AquarelleCaptureInkMeasurement,
} from './roto/aquarelleCaptureInk';
import './physicsPaintStudio.css';
const DEFAULT_ONION_STATE: Omit<PhysicsPaintOnionState, 'opacity'> = { enabled: false, previous: true, next: false, count: 1 };
// quick-261023-l35 (T-261023-l35-05): the close path waits at most this long
// for the script snapshot write before closing anyway.
const STUDIO_SCRIPT_SNAPSHOT_CLOSE_BUDGET_MS = 2000;
// 261028-k03 — Lift (the eraser) three-state copy. Every message names what
// happened AND what to do next; none is a 'success' status (the capsule hides
// its text on success, PhysicsPaintStudio.tsx:8069).
const AQUARELLE_LIFT_SCRIPT_OFF_REFUSAL = 'Eraser needs Script ON to erase recorded paint. Turn Script ON, or use Raster Key for a pixel-only erase.';
const AQUARELLE_LIFT_GROUP_REFUSAL = 'Group frames cannot be lifted — erase the source key instead.';
const AQUARELLE_LIFT_UNKNOWN_BASE_REFUSAL = "This key's pre-script base is unavailable — nothing changed.";
const AQUARELLE_LIFT_NO_CACHE_REFUSAL = "The frame's painted pixels are unavailable — nothing changed.";
const AQUARELLE_LIFT_PERMANENT_MESSAGE = 'Erased — removed pixels are permanent (no undo).';
const AQUARELLE_LIFT_FAILURE_MESSAGE = 'The erase did not commit — the picture is unchanged. The recorded Eraser applies on the next Apply.';
// 261101-o2m: Draft's entry arm could not resolve the frame's pre-script base.
// Without it every Draft commit would diverge from pixels whose base was never
// decided, and the settle's apply would fail closed (`durable-base-unknown`).
const DRAFT_ARM_REFUSAL_MESSAGE = 'Could not prepare this frame for Draft — the watercolor base could not be recovered.';
// 61-10 (VEC-02, T-61-34): the fixed path-edit refusal line (UI-SPEC E10).
// Copy is never interpolated with user text, and the stroke is left unchanged.
const VECTOR_PATH_REJECTION_MESSAGE = "Vector path rejected — this stroke's path could not be read. The stroke was left unchanged.";
/**
 * 261028-k03 D2 preflight. `normal` = the live-sheet path owns this stroke (no
 * committed paint to punch, or Script is off with no script to protect);
 * `refuse` = fail closed with `message` and record nothing; `erase` = punch the
 * displayed composite + the durable base through the physical-edit transaction.
 */
type AquarelleLiftErasePlan =
  | { kind: 'normal' }
  | { kind: 'refuse'; message: string }
  | {
      kind: 'erase';
      frame: number;
      trackId: string;
      keyId: string;
      scripted: boolean;
      willPinBase: boolean;
      /**
       * 261028-k03c D4: the durable base is UNKNOWN (a legacy scripted key).
       * The transaction must recover it from the displayed composite + a raw
       * script bake, validate it at ≤3/255 and punch it exactly once.
       */
      recoverBase: boolean;
    };
type ApplyStatus = 'idle' | 'applying' | 'success' | 'error';
/** quick-261101-f5v: one rastered key's outcome, shared by both Raster scopes. */
type RasterOneKeyOutcome =
  | 'rastered'
  | 'skipped'
  | 'stale'
  | 'unavailable'
  | 'reload-failed'
  | 'failed';
type GroupLifecycleDeleteTarget = Readonly<Omit<RotoGroupLifecycleDeleteTarget, 'mode'> & {
  operationKind: 'delete-group-frame' | 'delete-group';
}>;
type SoleOccurrenceDeleteTarget = Readonly<GroupLifecycleDeleteTarget & {
  operationKind: 'delete-group-frame';
}>;

// Quick 261019-mj2 Task 3: the ONE direct-paint promotion seam. A non-real
// cell (empty or generated/interpolated) paints immediately while the blank
// real key is created in parallel; the stroke's capture awaits this result and
// attaches to the created key. Never a buffer/replay path.
type RotoPaintPromotionSource = 'auto-key-paint';
interface RotoPaintPromotionSuccess {
  readonly ok: true;
  readonly keyId: string;
  readonly appFrame: number;
  readonly blankFrame: RenderedFramePayload;
}
interface RotoPaintPromotionFailure {
  readonly ok: false;
  readonly error: string;
  /** Underlying reason for the LOG (the capsule keeps the friendly copy). */
  readonly diagnostic?: string;
  /** The accepted command's prior snapshot — replayed when the parent created
   *  a key the child could no longer validate (no silent blank key). */
  readonly acceptedBefore?: RotoPhysicalEditSnapshot<RotoEditableState>;
  /** The accepted command identity + its after revision, needed for the replay
   *  provenance (undo = after → before). */
  readonly acceptedOperationId?: string;
  readonly acceptedSourceRevision?: string;
}
type RotoPaintPromotionResult = RotoPaintPromotionSuccess | RotoPaintPromotionFailure;
interface PendingRotoFirstPaintTarget {
  readonly launchOperationId: string;
  readonly layerId: string;
  readonly appFrame: number;
  readonly source: RotoPaintPromotionSource;
  /** Resolved by the helper BEFORE dispatch — the accepted-key reload
   *  suppression pins this as the frame's repaint base. */
  blankFrame: RenderedFramePayload | null;
  /** Quick 261022-cfn Task 1: which base `blankFrame` holds. A cloned base
   *  multiplies an aquarelle sheet over the previous key's paint; a blank base
   *  encodes the sheet alone. Assigned with `blankFrame`, before dispatch. */
  baseKind: 'clone' | 'blank';
  readonly promise: Promise<RotoPaintPromotionResult>;
  /** Set by the completed-mutation seam so the failure policy knows whether a
   *  stroke already landed on the live canvas. */
  completedMutationObserved: boolean;
}
const ROTO_AUTO_KEY_PROMOTION_ERROR = 'Could not create a Roto key on this frame — the stroke was discarded.';

/**
 * 49-03 (D-11 consumption half): bridge the store's resolved fond instruction
 * (the document-fallback authority) to the view's `PhysicPaintRotoBackgroundMetadata`
 * fond-layer prop. The round-trip is lossless for the two fallback arms: a solid
 * fallback maps to the White metadata (the selector's only solid arm, color
 * carried), a paper fallback maps to its texture with the grain controls. The
 * view re-resolves the metadata through `subscribeRotoPlaybackBackground` and
 * draws the same pixels the flattened path draws.
 */
function fondInstructionToFondMetadata(
  instruction: Extract<MissingRotoFrameDrawInstruction, { kind: 'background-only' }>,
): PhysicPaintRotoBackgroundMetadata {
  if (instruction.paperTexture) {
    return {
      background: instruction.paperTexture as PhysicPaintRotoBackgroundMetadata['background'],
      grainStrength: instruction.grainStrength ?? 0,
      grainScale: instruction.grainScale ?? 1,
      paperEmboss: instruction.paperEmboss ?? 0.3,
    };
  }
  return {
    background: 'white',
    grainStrength: 0,
    grainScale: 1,
    paperEmboss: 0.3,
    color: instruction.color,
  };
}

function getLinkedRotoGroupsForAction(
  loopClips: readonly PhysicPaintRotoLoopClip[],
  actionId: string | null,
): readonly PhysicPaintRotoLoopClip[] {
  if (!actionId) return [];
  const groupsById = new Map<string, PhysicPaintRotoLoopClip>();
  for (const loopClip of loopClips
    .filter((loopClip) => loopClip.scriptId === actionId)
    .sort((left, right) => left.placementStart - right.placementStart || left.loopId.localeCompare(right.loopId))) {
    if (!groupsById.has(loopClip.loopId)) groupsById.set(loopClip.loopId, loopClip);
  }
  return [...groupsById.values()];
}

function chooseCursorRelativeLinkedGroup(
  linkedGroups: readonly PhysicPaintRotoLoopClip[],
  cursorFrame: number,
): PhysicPaintRotoLoopClip | null {
  return linkedGroups.find((group) => group.placementStart >= cursorFrame)
    ?? linkedGroups[linkedGroups.length - 1]
    ?? null;
}

function reconcileRotoKeyRailSelection(
  selection: RotoKeyRailSelection | null,
  segments: readonly KeyRailSegment[],
): RotoKeyRailSelection | null {
  if (!selection) return null;
  return segments.some((segment) => (
    selection.firstKeyId === segment.firstKeyId
    && selection.keyIds.length === segment.keyIds.length
    && selection.keyIds.every((keyId, index) => keyId === segment.keyIds[index])
  )) ? selection : null;
}

/**
 * 43.6-08 (quick 260820-bjw): builds the session rail-set selection from the
 * accepted paste impact's ordered fresh identities — key-rail members keyed by
 * the fresh firstKeyId, loop members by the fresh loopId, anchor = first pasted
 * rail (RED 4). The identities are authoritative (fresh, guaranteed present in
 * the accepted document), so no reconcile is needed here.
 */
function buildPastedRailSetFromImpact(identities: readonly RotoRailSetPasteIdentity[]): RailSetSelectionState {
  const members: RailSetIdentity[] = identities.map((identity) => (
    identity.kind === 'loop'
      ? { kind: 'loop', loopId: identity.id }
      : { kind: 'key-rail', firstKeyId: identity.id }
  ));
  return Object.freeze({
    members: Object.freeze(members),
    anchor: members[0] ?? null,
  });
}

/** Resolve a set's members to visible intervals for the operation-result copy
 *  (UAT-3): key-rail via its segment, loop via its resolution range. Mirrors the
 *  strip's set-copy interval derivation. */
function resolveSetOperationIntervals(
  members: readonly RailSetIdentity[],
  keyRailSegments: readonly { firstKeyId: string; firstKeyFrame: number; lastKeyFrame: number }[],
  loopRanges: readonly { loopId: string; placementStart: number; effectiveEnd: number }[],
): RotoRailSetOperationResultMember[] {
  const intervals: RotoRailSetOperationResultMember[] = [];
  for (const member of members) {
    if (member.kind === 'key-rail') {
      const segment = keyRailSegments.find((candidate) => candidate.firstKeyId === member.firstKeyId);
      if (segment) {
        intervals.push({ kind: 'key-rail', firstFrame: segment.firstKeyFrame, effectiveEndExclusive: segment.lastKeyFrame + 1 });
      }
    } else {
      const range = loopRanges.find((candidate) => candidate.loopId === member.loopId);
      if (range) intervals.push({ kind: 'loop', firstFrame: range.placementStart, effectiveEndExclusive: range.effectiveEnd });
    }
  }
  return intervals;
}

/** Resolve a delete impact's members to visible intervals from the accepted
 *  BEFORE snapshot (robust after the rails are gone from the store): key-rail
 *  members resolve their keyIds to frames; loop members use their clip's source
 *  key frames, falling back to the placement anchor. */
function resolveDeleteOperationIntervals(
  members: readonly RailSetDeleteMember[],
  before: Readonly<{
    records: readonly { keyId: string; appFrame: number }[];
    loopClips: readonly { loopId: string; placementStart: number; sourceKeyIds: readonly string[] }[];
  }>,
): RotoRailSetOperationResultMember[] {
  const frameByKeyId = new Map(before.records.map((record) => [record.keyId, record.appFrame]));
  const intervals: RotoRailSetOperationResultMember[] = [];
  for (const member of members) {
    if (member.kind === 'key-rail') {
      const frames = member.keyIds
        .map((keyId) => frameByKeyId.get(keyId))
        .filter((frame): frame is number => typeof frame === 'number');
      intervals.push({
        kind: 'key-rail',
        firstFrame: frames.length > 0 ? Math.min(...frames) : 0,
        effectiveEndExclusive: frames.length > 0 ? Math.max(...frames) + 1 : 1,
      });
    } else {
      const clip = before.loopClips.find((candidate) => candidate.loopId === member.loopId);
      const frames = (clip?.sourceKeyIds ?? [])
        .map((keyId) => frameByKeyId.get(keyId))
        .filter((frame): frame is number => typeof frame === 'number');
      const anchor = frames.length > 0 ? Math.min(...frames) : (clip?.placementStart ?? 0);
      intervals.push({ kind: 'loop', firstFrame: anchor, effectiveEndExclusive: anchor + 1 });
    }
  }
  return intervals;
}

/**
 * 47-01 UAT round 8: collapse a burst of source revisions into ONE trailing
 * flush. The Studio's strip subscriptions re-render the whole component on
 * every paint event (physicPaintVersion bumps per stroke mutation, and the
 * strip rebuilds 600+ cell class strings per render) — the start-paint
 * stutter the user reported. A trailing throttle freezes the chrome while a
 * stroke is in flight and refreshes it shortly after the burst ends.
 */
function useTrailingThrottledRevision(source: ReadonlySignal<number>, delayMs: number): ReadonlySignal<number> {
  const throttled = useRef(signal(source.peek()));
  const timerRef = useRef<number | null>(null);
  const latestRef = useRef(source.peek());
  useEffect(() => {
    const flush = () => {
      timerRef.current = null;
      // 52.1: the chrome rebuild (600+ strip cells — the JS commit is ~130ms
      // but the layer rasterization storm it queues chokes the shared GPU
      // process for ~600ms) must never fire inside a paint cadence. Require
      // 1s of REAL quiet, not merely "idle at timer expiry": an inter-stroke
      // gap of 400ms+ flips interactionIdle while the user is about to press
      // the next stroke.
      const quietFor = performance.now() - readLastInteractionAt();
      if (!readInteractionIdle() || quietFor < delayMs) {
        timerRef.current = window.setTimeout(flush, 300);
        return;
      }
      throttled.current.value = latestRef.current;
    };
    const unsubscribe = effect(() => {
      const next = source.value;
      if (next === latestRef.current) return;
      latestRef.current = next;
      if (timerRef.current === null) {
        // 52.1: idle changes (e.g. a +Key click) must show promptly; only a
        // change arriving mid-gesture (paste-key at stroke start on a virgin
        // frame) waits for the long quiet window.
        const idleDelay = readInteractionIdle() && performance.now() - readLastInteractionAt() >= delayMs ? 150 : delayMs;
        timerRef.current = window.setTimeout(flush, idleDelay);
      }
    });
    return () => {
      unsubscribe();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);
  return throttled.current;
}

/**
 * 47 leak fix: module-level (identity-stable) active-track reader for the
 * background-metadata sync effect. An inline arrow here got a new identity
 * every Studio render, re-firing the effect every render — combined with the
 * store's unconditional revision bump that formed a self-sustaining ~65/s
 * render loop.
 */
function readDocumentActiveTrackId(layerId: string): string {
  return getEfxPaintDocument(layerId)?.activeTrackId ?? '';
}

// 52.1: the gesture-path documentSync flush must wait for real quiet, not the
// 400ms idle flip (which lands between two strokes). The full-document push
// (4.4MB) + main-window decode re-saturates the shared GPU process; at 1s of
// quiet that still fired inside a ~1.5s inter-stroke gap and froze the very
// next stroke ("always the 2nd stroke" on a fresh key). 2500ms puts the push +
// decode at a genuine stop. Matches CAPTURE_PRODUCE_QUIET_MS.
const DOCUMENT_SYNC_GESTURE_QUIET_MS = 2500;

// 260921-e21: how many AUTOMATIC re-flushes a failed document push may arm.
// The reference selection, the background image keyframes and the tracks added
// with (+) reach the main realm ONLY through this push, so a failed send must
// not consume the change — but the 2s debounce must never become an unbounded
// retry loop either. Past the budget the change stays owed and the close flush
// (user-driven, one-shot) is the last attempt.
const DOCUMENT_SYNC_MAX_AUTO_RETRIES = 3;

/**
 * 49-04 (Task 2): merges the main-webview library (authoritative imageStore)
 * with the Studio realm's own imageStore. quick-260921-bjm: the AUTHORITY
 * statement changed — a picker import is now performed by the MAIN realm and
 * the main realm's library record is the persisted one (`buildMceProject` →
 * manifest `images`), so the child copy is a LAUNCH-SNAPSHOT FALLBACK only:
 * it holds whatever the last launch hydration pushed in, never a new import.
 * The merge stays for that stale copy's sake and dedupes by asset id — the
 * same file imported once is never duplicated.
 */
function mergeImageLibraries(main: readonly MceImageRef[], studio: readonly MceImageRef[]): MceImageRef[] {
  const byId = new Map<string, MceImageRef>();
  for (const image of [...main, ...studio]) byId.set(image.id, image);
  return [...byId.values()];
}

// 261019-mj2 cache-loss: aquarelle MODE.transparent is OPAQUE transmittance
// (white = no pigment). A sheet captured after the engine was cleared is a
// near-uniform white texture that still encodes to tens of KB, so byte length
// cannot distinguish paint from a blank sheet. Sample a downscaled copy and
// measure ink against the white point; painted sheets measured 4.6-11.3 on
// this scale, blank textured sheets 0.05-0.12. Anything below the floor is a
// blank capture — committing it would overwrite real pixels.
// quick-261109-pwt follow-up (2026-11-09): the floor was 1, but a WET wash
// captured before the engine settles is far fainter than its baked look.
// Live trace: real strokes rejected at 0.71/0.93/0.94 while accepted ones
// scored 1.32-1.81 — the 1 floor sat inside the real-paint band, so leaving a
// frame quickly dropped the stroke entirely. 0.3 still keeps a 2.5x margin
// over the blank-sheet maximum (0.12).
// quick-261109-uj0 (2026-11-09): the shared module measures the historical
// luminance ink AND a color-aware pigment deficit against the sheet's own paper
// baseline. Acceptance is GLOBAL on either path: the localized 12x12 window is
// diagnostic only (accepting on it committed near-blank snapshots over fresh
// paint in the packaged-build UAT). The pigment path exists because yellow and
// orange pigment mostly absorbs blue, so a visible wash can stay luminance-bright
// and be rejected as "blank"; alpha cannot help because the sheet is OPAQUE
// transmittance (alpha 255). The module OWNS every capture ink threshold — the
// Studio declares none of its own.
function measureAquarelleCanvasInk(canvas: HTMLCanvasElement): AquarelleCaptureInkMeasurement {
  try {
    const sample = document.createElement('canvas');
    sample.width = AQUARELLE_CAPTURE_SAMPLE_SIZE;
    sample.height = AQUARELLE_CAPTURE_SAMPLE_SIZE;
    const context = sample.getContext('2d', { willReadFrequently: true });
    if (!context) return AQUARELLE_CAPTURE_INK_UNMEASURABLE;
    context.drawImage(canvas, 0, 0, AQUARELLE_CAPTURE_SAMPLE_SIZE, AQUARELLE_CAPTURE_SAMPLE_SIZE);
    const data = context.getImageData(0, 0, AQUARELLE_CAPTURE_SAMPLE_SIZE, AQUARELLE_CAPTURE_SAMPLE_SIZE).data;
    return measureAquarelleCaptureInk(data, AQUARELLE_CAPTURE_SAMPLE_SIZE, AQUARELLE_CAPTURE_SAMPLE_SIZE);
  } catch {
    // Measurement must never block a legitimate capture.
    return AQUARELLE_CAPTURE_INK_UNMEASURABLE;
  }
}
function roundAquarelleInk(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * 261027 (studio-strokes-lost-redraw UAT round 2): a recorded Water color
 * stroke belongs to the KEY it was captured on — never to a frame number.
 * The identity is the bound snapshot identity (layer + track), exactly the
 * script store's scope; a frame with no live key stays honestly null (the
 * event is retained in the file but can never seed a replacement key).
 */
function resolveStudioScriptKeyIdForFrame(
  identity: StudioScriptSnapshotIdentity | null,
  frame: number,
): string | null {
  if (!identity) return null;
  return physicPaintStore
    .getRotoRealKeyRecordByAppFrame(identity.layerId, identity.trackId, frame)
    ?.keyId ?? null;
}


export function PhysicsPaintStudio() {
  recordPhysicsPaintPerformanceCounter('render.studio');
  // 3.6 (261027-klx): the ONE app-owned mutation ledger and its ONE Roto port.
  // The ledger owns every accepted watercolor stroke id and emits completion
  // SYNCHRONOUSLY, so copy/apply can never deadlock waiting on a raster. The
  // port is the single object identity the Roto clipboard keys its
  // accepted-target WeakMap by — the SAME instance must reach every seam
  // (`updateEngine`, the completion path, the duplicate/script ports), or
  // `getAcceptedTarget` reads null for everything and every apply refuses.
  const paintMutationLedgerRef = useRef<ReturnType<typeof createPaintMutationLedger> | null>(null);
  if (paintMutationLedgerRef.current === null) paintMutationLedgerRef.current = createPaintMutationLedger();
  const paintMutationLedger = paintMutationLedgerRef.current;
  const aquarelleSnapshotRef = useRef<(() => HTMLCanvasElement | null) | null>(null);
  const rotoMutationPortRef = useRef<ReturnType<typeof getRotoPort> | null>(null);
  if (rotoMutationPortRef.current === null) {
    rotoMutationPortRef.current = getRotoPort(paintMutationLedger, {
      // The live aquarelle sheet, read at capture time. Null is passed straight
      // through (never a blank canvas substitute).
      copyLiveAlphaCanvas: () => aquarelleSnapshotRef.current?.() ?? null,
    });
  }
  // Set by the block above on the first render and never reassigned.
  const rotoMutationPort = rotoMutationPortRef.current!;
  // The narrow watercolor engine port, published by `AquarelleCanvasLayer` and
  // null on teardown. A ref mirrors it for synchronous seams; the lifecycle
  // engine state re-renders this component when the mount comes up.
  const aquarelleEnginePortRef = useRef<AquarelleEnginePort | null>(null);
  const handleAquarelleEnginePortReady = useCallback((port: AquarelleEnginePort | null) => {
    aquarelleEnginePortRef.current = port;
  }, []);
  // 261030-cnq: the Alt-hold arming hook (window keydown/keyup/blur + document
  // hide). Declared BELOW the engine-port ref: the pick handler reads the port.
  useAquarelleColorPicker();
  // quick 261227-qi8: the hold-to-peek photo hook — window keydown/keyup/blur
  // + document hide.
  useAquarellePhotoPeek();
  const [isPlaying, setIsPlaying] = useState(false);
  // 38.1-D-01/D-08: the playback per-tick surface is signal-backed — written
  // by onStart/onFrame per tick and read ONLY via .peek() (statusMessage) or
  // by the narrow sanctioned live surfaces (playback canvas image, nav-pill
  // current-frame indicator). Never .value-read in the Studio render body or
  // the view-model literal: that would re-subscribe the whole Studio per tick.
  const rotoPlaybackFrameIndex = useSignal(0);
  const rotoPlaybackFrameCount = useSignal(0);
  // 49-05 Task 2 (S4): the selected Background clip — a click on a Bg clip rail
  // routes here; the right-panel `Background Clip` section (49-06) consumes it.
  const selectedBackgroundClipId = useSignal<string | null>(null);
  // 49-06 (UAT round 7): the Replace-image target clip — set when the section's
  // Replace button opens the picker; the confirm path swaps that clip's source
  // instead of adding a new clip. Cleared on confirm/cancel.
  const backgroundReplaceTargetClipId = useSignal<string | null>(null);
  // 49-06 (UAT round 2): the placement-target frame — clicking an empty Bg row
  // cell selects it; the Import control then lands the new clip AT that frame
  // (import-at-playhead alone was undiscoverable — the frame click is the
  // placement gesture).
  const backgroundPlacementFrame = useSignal<number | null>(null);
  // 49-06 (UAT round 2): the right-panel tool tab. The Studio owns it so a Paint
  // track selection returns the panel to Track option and a Bg rail selection
  // opens the Background option tab (selection-driven, never stuck on the clip).
  const rightPanelToolTab = useSignal<'paint' | 'track' | 'background' | 'audio'>('paint');
  // 261024-p5q UAT: the sidebar Color tab's commit boundary recolors the
  // selected strokes. The watercolor handler is declared later in the body;
  // the ref (plain, render-body ref-style write) keeps this earlier handler
  // pointing at the latest one. The brush path calls its adapter directly.
  const aquarelleAppearanceCommitRef = useRef<
    ((ids: readonly number[], patch: ScriptStrokeAppearancePatch) => Promise<boolean>) | null
  >(null);
  // 261111-wd6: the Color tab's per-vertex branch writes through the ONE
  // path-edit commit, which is declared later in the body (TDZ) — the same
  // render-body ref convention as `aquarelleAppearanceCommitRef`.
  const aquarellePathEditCommitRef = useRef<
    ((mutationId: number, anchors: readonly AquarelleAnchor[]) => Promise<number | null>) | null
  >(null);
  // 261031-cf9: the Rebake handler is declared above the history hook it must
  // record through (TDZ), so the ledger recorder travels by ref (the same
  // render-body write convention as `aquarelleAppearanceCommitRef`).
  const aquarelleScriptEditRecorderRef = useRef<((editId: number) => void) | null>(null);
  /* ---------------------------------------------------------------------------
   * 52.5-01b (D-02/D-03/D-05) + 261008-ig1 Task 2 + 261008-ryq: the Document
   * sound signals. They live HERE, ABOVE the keyboard hook — its state object
   * reads `selectedSoundId`, so a declaration further down would hit the TDZ on
   * first render. The controller (:usePhysicsPaintAudioController below) and
   * every handler stay where they are: only lazy arrows / event handlers reach
   * them, never the memo factory itself.
   * - `selectedSoundId` — the Studio-owned selection (D-01): handlers are the
   *   ONLY writers (band press, list-row click, dblclick, reveal, remove).
   * - `audioModalTarget` — clipId | '' | null: the modal's open target
   *   (261008-ryq: the clip LIST lives in the sidebar Audio tab — '' opens on
   *   the zero-clip empty state, a clipId opens the single-clip editor,
   *   null = closed (Escape/X clear it)).
   * - `audioImportMode` — the intent the last onImportRequest carried
   *   ('append' = fresh clip, 'replace' = selected clip's source).
   * - `revealRequest` — {frame, nonce} one-shot viewport positioning for a
   *   selected/revealed clip (the strip rides the qad math per nonce).
   * - `missingAudioSourcePaths` — 261009-ofk disk-based missing-file probe:
   *   the set of sourcePath values whose file does not resolve on disk.
   *   null = not probed yet and the probe reports "present" (no false-missing
   *   flash at boot); refreshed on mount and after every in-gallery import.
   * ------------------------------------------------------------------------- */
  const selectedSoundId = useSignal<string | null>(null);
  const audioModalTarget = useSignal<string | null>(null);
  const audioImportMode = useSignal<'append' | 'replace'>('append');
  const revealRequest = useSignal<{ frame: number; nonce: number } | null>(null);
  const missingAudioSourcePaths = useSignal<ReadonlySet<string> | null>(null);
  // UAT round 5: the gallery probe also carries the project directory, which
  // is the fallback root for the reopen peaks-ensure when no documentAudio
  // section is routed (see the effect below).
  const audioProjectDir = useSignal<string | null>(null);
  // 50-UAT (modal redesign): the floating Photo Reference dialog — a Studio-owned
  // signal so the strip camera icon opens it and the dialog self-closes. The
  // dialog stays open behind the full-area reference picker so an Import/
  // Replace confirm updates it in place.
  const referenceDialogOpen = useSignal(false);
  // 261022-o2a: the Tools Scripts actions (Load + Apply / Create Rail) open the
  // floating Script picker instead of acting on the sidebar selection. The
  // signal carries the intent so one dialog serves both actions; null = closed.
  const scriptPickerIntent = useSignal<'load-apply' | 'create-rail' | null>(null);
  const [launchContext, setLaunchContextState] = useState<PhysicPaintLaunchContext | null>(() => parsePhysicsPaintLaunchContext(window.location));
  const launchContextRef = useRef<PhysicPaintLaunchContext | null>(launchContext);
  launchContextRef.current = launchContext;
  // 64-07 (MED-17): the ACTIVE paint-layer document's emboss light, resolved
  // at CALL time — a getter, never a copied prop, so the live sheet's per-frame
  // read, every bake and the content signature all see the current document.
  // 64-19 (CR-01): hoisted above the roto frame projections — their ref
  // initializers below run DURING this render, before the old site, and the
  // light term now keys every real-frame cache revision.
  const documentLight = (): PaintDocumentLight | undefined => {
    const layerId = launchContextRef.current?.layerId;
    return layerId ? getEfxPaintDocument(layerId)?.light : undefined;
  };
  // 64-21 (MED-02): the ACTIVE paint-layer document's sheet seed — the recorded
  // field, or the layer-id derivation for an old document, so the live sheet
  // and every bake land on the same grain with no migration. A getter on the
  // light's exact terms: resolved at CALL time, never a copied prop.
  const documentPaperSeed = (): number | undefined => {
    const layerId = launchContextRef.current?.layerId;
    if (!layerId) return undefined;
    return getEfxPaintDocument(layerId)?.paperSeed ?? derivePaperSeed(layerId);
  };
  // quick 261213-tpo (L6): the ACTIVE paint-layer document's Solid Bristle
  // tuning bag — the light getter's exact terms: resolved at CALL time, never
  // a copied prop, so every bake, the content signature and the cache terms
  // see the current document.
  const documentSolidTuning = (): PaintDocumentSolidTuning | undefined => {
    const layerId = launchContextRef.current?.layerId;
    return layerId ? getEfxPaintDocument(layerId)?.solidTuning : undefined;
  };
  // 47-01 UAT round 8: the strip data subscriptions below re-render the whole
  // Studio on every paint event; a trailing throttle collapses a stroke
  // burst into one flush so the chrome freezes while painting (the user's
  // start-paint stutter). 52.1: delay raised 150ms → 1000ms and the flush is
  // idle-gated — the strip only rebuilds after a real pause, so a paint cadence
  // with sub-second gaps never lands a rebuild between strokes. The canvas and
  // the push effect keep the RAW physicPaintVersion — only the strip chrome
  // reads the throttled revision.
  const throttledPaintRevision = useTrailingThrottledRevision(physicPaintVersion, 1000);
  // 52.1: key creation on a virgin frame bumps efxPaintVersion (structural)
  // mid-stroke — the raw subscription above rebuilt the 626-cell strip DURING
  // stroke 1 (measured 131ms) and flooded the shared GPU process right before
  // stroke 2 landed. The strip data memos read a throttled copy instead;
  // engine-facing effects (canvasMount/canvasStack/documentSync) keep the raw
  // signal. When idle (a +Key click), the flush below still lands in ~150ms.
  const throttledEfxRevision = useTrailingThrottledRevision(efxPaintVersion, 1000);
  // regression-refresh-multi-paint Layer 2: the completion reconcile paints at
  // the ACCEPTED document's CONTENT token (monotonic, content-derived) instead
  // of a content-agnostic session generation. The reconcile ceiling keeps the
  // engine's applied gate in the content-token space so a stale frame (older
  // content revision — e.g. the pixel-cache retry or the frame-editing effect
  // re-issuing a PARTIAL render) is dropped by the engine's preview-base seam.
  // Navigation still supersedes by clearing the base first, and the reconcile
  // itself always paints: max(acceptedToken, applied) is never below the applied
  // gate, and the accepted token is the newest content-derived token assigned.
  // 46-01: the ACTIVE track identity for a launch (the launch IS the document —
  // D-03 — so the carried activeTrackId is the identity authority). The
  // document field is typed optional for legacy parsing tolerance; at runtime
  // every v1.0 launch carries it, and the store rejects writes to unknown
  // tracks, so a missing document fails closed.
  const trackIdOfLaunch = (lc: PhysicPaintLaunchContext | null | undefined): string => lc?.document?.activeTrackId ?? '';
  // 47-01 (TML-03): the routing authority follows the DOCUMENT's current active
  // track — row click / addTrack / duplicateTrack switch it through
  // setActiveTrackId, and every mutation, lane read, and canvas token
  // re-resolves the live id. The launch snapshot is only the fallback for
  // legacy parsing tolerance.
  const studioActiveTrackId = (): string => {
    const lc = launchContextRef.current;
    if (!lc?.layerId) return '';
    return getEfxPaintDocument(lc.layerId)?.activeTrackId ?? trackIdOfLaunch(lc);
  };
  const rotoPreviewBaseContentToken = () => physicPaintStore.getContentToken(launchContextRef.current?.layerId ?? '', studioActiveTrackId());
  const selectedKeyId = useSignal<string | null>(getCarriedRotoPhysical(launchContext)?.selectedKeyId ?? null);
  // 47 close-out: a one-click cross-track selection is applied SYNCHRONOUSLY
  // in the click handler — the deferred seam effect ran after the paint, so
  // the first click's selection was never visible (the 2-click bug). This ref
  // is a "don't reseed" guard for the track-switch reset effect: the click
  // handler sets it, and the reset effect consumes it on the switch commit.
  const crossTrackSelectionPendingRef = useRef(false);
  const selectedLoopClipId = useSignal<string | null>(null);
  const selectedLoopClipIds = useSignal<readonly string[]>([]);
  // Session-local Key Rail selection: exact first-key plus ordered members,
  // never persisted and never sent across the bridge.
  const selectedRotoKeyRail = useSignal<RotoKeyRailSelection | null>(null);
  const loopSelectionAnchorId = useSignal<string | null>(null);
  const activeLinkedLoopClipId = useSignal<string | null>(null);
  // Session-local multi-selection (Pattern 5; D-02/D-05): keyId-only, never
  // persisted, never sent across the bridge — only selectedKeyId persists.
  const selectedKeyIds = useSignal<readonly string[]>([]);
  // Quick 261124-gfy: the Roto clipboard kind for the key-actions row — a
  // session-local signal (default raster; a fresh Studio mount is the reset),
  // never persisted and never bridged. The strip mirrors it, and the four
  // routing wrappers below dispatch on it so the buttons and Cmd+C/X/V agree.
  const rotoClipboardMode = useSignal<'raster' | 'script'>('raster');
  const selectionAnchorKeyId = useSignal<string | null>(null);
  const rotoSpacingSelection = useSignal<PhysicsPaintRotoSpacingSelection | null>(null);
  // Session-local multi-rail selection SET (Pattern 5; D-01/D-05): cross-type
  // identities only, never persisted, never sent across the bridge — null when
  // empty (an empty set is a valid no-rail-selection scope).
  const railSetSelection = useSignal<RailSetSelectionState | null>(null);
  const [soleOccurrenceDeleteTarget, setSoleOccurrenceDeleteTarget] = useState<SoleOccurrenceDeleteTarget | null>(null);
  const [soleOccurrenceDeleteError, setSoleOccurrenceDeleteError] = useState<string | null>(null);
  const soleOccurrenceDeleteCancelRef = useRef<HTMLButtonElement>(null);
  const soleOccurrenceDeleteDialogRef = useRef<HTMLDivElement>(null);
  const soleOccurrenceDeleteReturnFocusRef = useRef<HTMLElement | null>(null);
  // 261029: the C shortcut confirms before clearing — Trash itself stays
  // one-click, but the keyboard path can no longer destroy a frame silently.
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const clearConfirmCancelRef = useRef<HTMLButtonElement>(null);
  const clearConfirmDialogRef = useRef<HTMLDivElement>(null);
  const clearConfirmReturnFocusRef = useRef<HTMLElement | null>(null);
  const groupLifecycleDeleteExecuteRef = useRef<(target: GroupLifecycleDeleteTarget) => Promise<boolean>>(async () => false);
  const railSetDeleteExecuteRef = useRef<(target: Readonly<{
    operationKind: 'delete-rails';
    members: readonly RailSetDeleteMember[];
  }>) => Promise<boolean>>(async () => false);
  // 43.6-08 (quick 260820-bjw): rail-set Paste/Duplicate execute + session
  // rail-set clipboard slot. The execute ref mirrors railSetDeleteExecuteRef;
  // the clipboard read/write refs bridge the timeline-actions input ports to
  // the session slot (assigned after rotoKeyUtilities exists, since the
  // session lives there — same deferred-ref pattern as the execute refs).
  const railSetPasteExecuteRef = useRef<(input: Readonly<{
    operationKind: 'paste';
    placementMode: RotoRailSetCopyPlacementMode;
    destinationAppFrame?: number;
    payload: RotoRailSetCopyPayload;
  }>) => Promise<boolean>>(async () => false);
  const railSetClipboardReadRef = useRef<() => RotoRailSetCopyPayload | null>(() => null);
  const railSetClipboardWriteRef = useRef<(payload: RotoRailSetCopyPayload | null) => void>(() => {});
  // 59-12 Task 2: Motion-key stepping moves the playhead through the SAME
  // navigation seam as every other seek. handleNavigateToSyncedFrame is
  // defined far below the timeline-actions hook, so the input port reads this
  // deferred ref (same pattern as the execute refs above).
  const navigateToAppFrameRef = useRef<(frame: number) => void>(() => {});
  const initialCarried = launchContext ? getCarriedRotoPhysical(launchContext) : null;
  // debug studio-reopen-empty-boot: the launch SEED is tolerant — a record whose
  // bytes could not be materialized at the launch door (reported loudly there)
  // boots as missing content instead of bricking the Studio. The publish path
  // keeps the strict projection.
  const latestRotoFramesRef = useRef<PhysicPaintRotoCacheFrame[]>(initialCarried ? recordsAsRuntimeFramesToleratingReferences(initialCarried, documentLight(), documentSolidTuning()) : []);
  // 47 close-out UAT round 9: which track latestRotoFramesRef currently holds.
  const latestRotoFramesTrackRef = useRef<string>(trackIdOfLaunch(launchContext));
  // studio-realm-divergence (nature: contract): which structural revision
  // latestRotoFramesRef currently holds. A move/cut/paste changes a track's
  // frames WITHOUT changing the active track, so a track-switch-only reseed
  // left the OLD frames in the ref — and those painted as green cells next to
  // the just-landed keys ("phantom keys from the dragged rail").
  const latestRotoFramesRevisionRef = useRef<number>(-1);
  const setLaunchContext = useCallback((update: PhysicPaintLaunchContext | null | ((current: PhysicPaintLaunchContext | null) => PhysicPaintLaunchContext | null)) => {
    setLaunchContextState((current) => {
      const next = typeof update === 'function' ? update(current) : update;
      launchContextRef.current = next;
      if (next?.operationId !== current?.operationId || next?.layerId !== current?.layerId) {
        const carried = next ? getCarriedRotoPhysical(next) : null;
        // debug studio-reopen-empty-boot: THE production throw site — this
        // updater runs synchronously inside the setter, so a strict assertion
        // here aborted the whole launch replacement handoff and froze the
        // Studio at its pre-launch shell. Tolerant seed: skip, never brick.
        latestRotoFramesRef.current = carried ? recordsAsRuntimeFramesToleratingReferences(carried, documentLight(), documentSolidTuning()) : [];
        selectedKeyId.value = carried?.selectedKeyId ?? null;
        // Launch replacement resets the multi-selection exactly like the
        // single selection (Pattern 5): a replaced launch never inherits a
        // stale set or anchor.
        selectedKeyIds.value = selectedKeyId.value === null ? [] : [selectedKeyId.value];
        selectionAnchorKeyId.value = selectedKeyId.value;
        rotoSpacingSelection.value = null;
        railSetSelection.value = null;
        // 43.6-06 (D-14): a replaced launch starts solo disarmed — the
        // session-only arm never survives a launch replacement.
        disarmSolo();
        // 43.6 D-06: a replaced launch prunes the session-only snapshot
        // side-channel alongside the set itself (T-43.6-03).
        clearRailSetSnapshots();
        selectedLoopClipId.value = null;
        selectedLoopClipIds.value = [];
        selectedRotoKeyRail.value = null;
        loopSelectionAnchorId.value = null;
        activeLinkedLoopClipId.value = null;
      } else if (next && next.startFrame !== current?.startFrame) {
        // 48-06 (R-2click): reseed against the LIVE document's active track —
        // the launch snapshot's activeTrackId still points at the track that
        // was active at the last launch replacement, so after a track switch
        // the rAF startFrame propagation looked up the key on the WRONG track,
        // found nothing, and cleared the synchronous click selection (the
        // first click selected, the reseed cleared, only the second click on
        // the same frame survived — startFrame unchanged, no reseed branch).
        const liveTrackId = getEfxPaintDocument(next.layerId)?.activeTrackId ?? trackIdOfLaunch(next);
        // studio-realm-divergence probe: startFrame landed (propagation made
        // it through) — record where the document cursor stood BEFORE this
        // reseed closes the gap.
        // 59-12 UAT fix (instant deselect): a navigation while a RAIL is
        // selected must not auto-select the frame's drawing key. Doing so made
        // the render-body scope guard clear the rail selection — collapsing the
        // motion block and unmounting the canvas gizmo on the very press that
        // started the drag.
        if (selectedRotoKeyRail.peek() === null) {
          const spacingSelection = rotoSpacingSelection.peek();
          // quick-261124 (multi-select glow): an EXPLICIT multi-selection
          // (Cmd/Ctrl toggle, Shift range, Select All) is the user's current
          // intent. A startFrame propagation already in flight when that
          // gesture landed used to reach this branch one frame later and
          // collapse the set to the frame's key — the selection glowed and
          // then vanished. Keep the set and its anchor; the single-selection
          // reconciliation (I-09) stays for every other navigation.
          const keepMultiSelection = spacingSelection === null && selectedKeyIds.peek().length >= 2;
          selectedKeyId.value = physicPaintStore.getRotoRealKeyRecordByAppFrame(next.layerId, liveTrackId, next.startFrame)?.keyId ?? null;
          physicPaintStore.setRotoPhysicalSelection(next.layerId, liveTrackId, selectedKeyId.value, next.startFrame);
          if (!keepMultiSelection) {
            selectedKeyIds.value = spacingSelection?.selectedSourceKeyIds
              ?? (selectedKeyId.value === null ? [] : [selectedKeyId.value]);
            selectionAnchorKeyId.value = spacingSelection
              ? spacingSelection.sourceKeyIds[spacingSelection.anchorSourceIndex] ?? null
              : selectedKeyId.value;
          }
        } else {
          physicPaintStore.setRotoPhysicalSelection(next.layerId, liveTrackId, null, next.startFrame);
        }
      }
      return next;
    });
  }, []);
  // 38.1 D-04/D-05: one rAF UI flush scheduler and one navigation generation
  // counter per Studio instance (never module scope — two Studio windows must
  // not share navigation generations). The scheduler caps startFrame-driven
  // Studio renders at one per animation frame with latest-state-at-fire-time;
  // the generation counter skips canvas paints superseded by a newer
  // navigation while a never-superseded (discrete-click) generation always
  // paints. The mount-scoped cleanup revokes any pending rAF so an unmounted
  // Studio never flushes (external-sync disposal, not an effect chain).
  const rotoUiFlushScheduler = useMemo(() => createRotoUiFlushScheduler(), []);
  const rotoNavigationGeneration = useMemo(() => createRotoNavigationGeneration(), []);
  useEffect(() => () => { rotoUiFlushScheduler.dispose(); }, [rotoUiFlushScheduler]);
  // 38-11: per-Studio identity memos backing the memo-wrapped tool rail and
  // right panel (never module scope — two Studio windows must not share
  // caches). A startFrame-only Studio render feeds Object.is-identical deps,
  // resolve returns the cached props object, and preact/compat memo's default
  // shallow compare skips the subtree. Deps enumerate exactly the values each
  // build references — never the Studio's frame cursor.
  const layoutPropsMemo = useRef(createIdentityMemo()).current;
  const topBarPropsMemo = useRef(createIdentityMemo()).current;
  const toolRailPropsMemo = useRef(createIdentityMemo()).current;
  const rightPanelPropsMemo = useRef(createIdentityMemo()).current;
  const playScriptDialogPropsMemo = useRef(createIdentityMemo()).current;
  const referenceDialogPropsMemo = useRef(createIdentityMemo()).current;
  // 261022-o2a: the picker bundle memo sits beside the reference dialog memo —
  // the dialog re-resolves only when its visibility/intent changes.
  const scriptPickerDialogPropsMemo = useRef(createIdentityMemo()).current;
  // quick 261024-p5q: the Stroke Settings bundle re-resolves only when the
  // active module, the Brush Move gate, the play frame or the canvas size move.
  const strokeSettingsDialogPropsMemo = useRef(createIdentityMemo()).current;
  const canvasStackPropsMemo = useRef(createIdentityMemo()).current;
  const canvasMountPropsMemo = useRef(createIdentityMemo()).current;
  const scheduleRotoStartFramePropagation = useCallback((frame: number) => {
    rotoUiFlushScheduler.schedule(() => {
      const propagationStartedAtMs = performance.now();
      setLaunchContext((current) => current ? { ...current, startFrame: frame } : current);
      requestAnimationFrame(() => {
        recordPhysicsPaintPerformance({ stage: 'studio.startFramePropagation', category: 'async-elapsed', durationMs: performance.now() - propagationStartedAtMs, timestamp: performance.now(), sourceFrame: frame });
      });
    });
  }, [rotoUiFlushScheduler, setLaunchContext]);
  const handleRequestSoleOccurrenceDeleteWarning = useCallback((target: SoleOccurrenceDeleteTarget) => {
    soleOccurrenceDeleteReturnFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    setSoleOccurrenceDeleteError(null);
    setSoleOccurrenceDeleteTarget(target);
    queueMicrotask(() => { soleOccurrenceDeleteCancelRef.current?.focus(); });
  }, []);
  const closeSoleOccurrenceDeleteDialog = useCallback(() => {
    setSoleOccurrenceDeleteError(null);
    setSoleOccurrenceDeleteTarget(null);
    queueMicrotask(() => {
      soleOccurrenceDeleteReturnFocusRef.current?.focus();
      soleOccurrenceDeleteReturnFocusRef.current = null;
    });
  }, []);
  const handleSoleOccurrenceDeleteDialogKeyDown = useCallback((event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSoleOccurrenceDeleteDialog();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = Array.from(
      soleOccurrenceDeleteDialogRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [],
    );
    if (focusables.length === 0) return;
    const currentIndex = focusables.indexOf(document.activeElement as HTMLButtonElement);
    const nextIndex = event.shiftKey
      ? (currentIndex <= 0 ? focusables.length - 1 : currentIndex - 1)
      : (currentIndex >= focusables.length - 1 ? 0 : currentIndex + 1);
    event.preventDefault();
    focusables[nextIndex]?.focus();
  }, [closeSoleOccurrenceDeleteDialog]);
  const openClearConfirm = useCallback(() => {
    clearConfirmReturnFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    setClearConfirmOpen(true);
    queueMicrotask(() => { clearConfirmCancelRef.current?.focus(); });
  }, []);
  const closeClearConfirm = useCallback(() => {
    setClearConfirmOpen(false);
    queueMicrotask(() => {
      clearConfirmReturnFocusRef.current?.focus();
      clearConfirmReturnFocusRef.current = null;
    });
  }, []);
  const handleClearConfirmDialogKeyDown = useCallback((event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      closeClearConfirm();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = Array.from(
      clearConfirmDialogRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [],
    );
    if (focusables.length === 0) return;
    const currentIndex = focusables.indexOf(document.activeElement as HTMLButtonElement);
    const nextIndex = event.shiftKey
      ? (currentIndex <= 0 ? focusables.length - 1 : currentIndex - 1)
      : (currentIndex >= focusables.length - 1 ? 0 : currentIndex + 1);
    event.preventDefault();
    focusables[nextIndex]?.focus();
  }, [closeClearConfirm]);
  const handleConfirmSoleOccurrenceDelete = useCallback(async () => {
    if (soleOccurrenceDeleteTarget === null) return;
    setSoleOccurrenceDeleteError(null);
    const accepted = await groupLifecycleDeleteExecuteRef.current(soleOccurrenceDeleteTarget);
    if (!accepted) {
      setSoleOccurrenceDeleteError('Delete rejected because the Rail changed. Review the current frame and try again.');
      return;
    }
    closeSoleOccurrenceDeleteDialog();
  }, [closeSoleOccurrenceDeleteDialog, soleOccurrenceDeleteTarget]);
  const bridgeMode = usePhysicsPaintBridgeMode();
  const bridgeModeRef = useRef(bridgeMode);
  bridgeModeRef.current = bridgeMode;
  // studio-paint-1s-stall: publish the Studio's paint activity to the main
  // realm so its autosave defers while painting (~4 s quiet before saving,
  // flush on blur/close) instead of firing its ~1 s save mid-stroke.
  useStudioPaintActivityPublisher();
  // studio-realm-divergence (nature: contract): declared here (not with the
  // other document-sync state further down) so the coordinator's bridge ports
  // can flush the pending sync before every physical-edit send.
  const flushDocumentSyncRef = useRef<() => Promise<void>>(async () => {});
  // 59-12 UAT fix (data loss): the same forward-ref pattern — the Motion
  // commands are created ABOVE the document-sync state, and a Motion commit
  // must arm it or the keys never reach the main document.
  const motionDocumentSyncArmRef = useRef<() => void>(() => {});
  // 59-12 UAT fix (data loss): immediate push on every Motion commit.
  const motionDocumentSyncPublishRef = useRef<() => void>(() => {});
  // 41-04 (D-05): the audio ownership guard sends its claim/release events
  // through the dual-transport sender with the live bridge mode. The guard
  // module is transport-agnostic (session state only); this effect is the
  // single wiring point, cleaned up on Studio unmount.
  useEffect(() => {
    efxPaintAudioOwnership.configure({
      claimSender: (claim) => {
        void sendPhysicPaintAudioOwnership(claim, bridgeModeRef.current).catch((error) => {
          console.warn('[PhysicsPaintStudio] audio ownership event failed', error);
        });
      },
    });
    return () => efxPaintAudioOwnership.configure({ claimSender: null });
  }, []);
  // 41-04 (D-14): the Audio Preview toggle intent flips the session signal;
  // the immediate mid-playback effect (stop/resume at the live cursor) routes
  // through the monitor funnel inside setAudioPreviewEnabled.
  const handleAudioPreviewToggle = useCallback(() => {
    setAudioPreviewEnabled(!audioPreviewEnabled.peek());
  }, []);
  // Physical selection state (D-01/D-10): selectedKeyId is the stable real-key
  // identity, rotoKeyRecords and rotoInterpolationState are derived from the
  // store's validated physical records and canonical interpolation state.
  // 47-01 (TML-03): the active-track reads resolve the LIVE document id and
  // subscribe to efxPaintVersion too — setActiveTrackId bumps only the
  // document clock, so a row click / add / duplicate must re-resolve these
  // residuals against the newly active track ("the Studio re-reads on
  // efxPaintVersion").
  //
  // studio-realm-divergence (nature: contract): the live active-track id is a
  // memo key, not just a body read. multiTrackRowBundle subscribes to the RAW
  // efxPaintVersion, so setActiveTrackId re-renders the Studio and swaps the
  // rich lane onto the new row immediately — but these memos were keyed only
  // on the THROTTLED revisions (1s quiet + 300ms retries). The lane therefore
  // painted the PREVIOUS track's keys at the NEW row for 1-2s: the phantom-key
  // window after a track switch, and the "source keys duplicated onto the
  // destination" look after a cross-track drag (the destination row updates
  // instantly through its own track revision while the lane kept the source's
  // records). Content churn stays throttled; only an identity change — which
  // is rare and already re-rendered the component — recomputes these.
  //
  // studio-realm-divergence (nature: contract): `rotoPhysicalRevision` is the
  // STRUCTURAL clock — it bumps on record/loop/break replacement (move, cut,
  // paste, +Key) and NOT on per-stroke frame writes. Keying these memos on it
  // makes a structural edit repaint the lane immediately instead of sitting in
  // the 1s stroke-throttle window, where a completed move still drew the old
  // keys ("phantom keys") and the just-landed copy read as a duplicate.
  const activeTrackIdForReads = studioActiveTrackId();
  const rotoKeyRecords = useMemo(() => launchContext ? physicPaintStore.getRotoRealKeyRecords(launchContext.layerId, activeTrackIdForReads) : [], [launchContext?.layerId, activeTrackIdForReads, rotoPhysicalRevision.value, throttledPaintRevision.value, throttledEfxRevision.value]);
  const rotoIncomingInterpolationBreakKeyIds = useMemo(
    () => launchContext ? physicPaintStore.getRotoPhysicalIncomingInterpolationBreakKeyIds(launchContext.layerId, activeTrackIdForReads) : [],
    [launchContext?.layerId, activeTrackIdForReads, rotoPhysicalRevision.value, throttledPaintRevision.value, throttledEfxRevision.value],
  );
  const rotoInterpolationState = useMemo(() => launchContext ? physicPaintStore.getRotoPhysicalInterpolationState(launchContext.layerId, activeTrackIdForReads) : PHYSIC_PAINT_ROTO_INTERPOLATION_DISABLED, [launchContext?.layerId, activeTrackIdForReads, rotoPhysicalRevision.value, throttledPaintRevision.value, throttledEfxRevision.value]);
  const rotoLoopClips = useMemo(() => launchContext ? physicPaintStore.getRotoPhysicalLoopClips(launchContext.layerId, activeTrackIdForReads) : PHYSIC_PAINT_ROTO_LOOP_CLIPS_EMPTY, [launchContext?.layerId, activeTrackIdForReads, rotoPhysicalRevision.value, throttledPaintRevision.value, throttledEfxRevision.value]);
  const keyRailGroupOwnedKeyIds = useMemo(() => {
    const owned = new Set<string>();
    for (const clip of rotoLoopClips) {
      clip.sourceKeyIds.forEach((keyId) => owned.add(keyId));
      (clip.frameOverrides ?? []).forEach((override) => owned.add(override.keyId));
    }
    return owned;
  }, [rotoLoopClips]);
  const keyRailSegments = useMemo(() => deriveKeyRailSegments({
    orderedRealKeys: [...rotoKeyRecords].sort((left, right) => (
      left.appFrame - right.appFrame || left.keyId.localeCompare(right.keyId)
    )),
    incomingInterpolationBreakKeyIds: new Set(rotoIncomingInterpolationBreakKeyIds),
    groupOwnedKeyIds: keyRailGroupOwnedKeyIds,
  }), [keyRailGroupOwnedKeyIds, rotoIncomingInterpolationBreakKeyIds, rotoKeyRecords]);
  // 58-05 (RAIL-01): the segment lookup the inspector projection and the open
  // handler share. A memo, not a per-render Map, so its identity is usable as
  // a right-panel memo dependency (createIdentityMemo compares with Object.is).
  const keyRailSegmentByFirstKeyId = useMemo(
    () => new Map(keyRailSegments.map((segment) => [segment.firstKeyId, segment] as const)),
    [keyRailSegments],
  );
  const effectiveSelectedRotoKeyRail = reconcileRotoKeyRailSelection(
    selectedRotoKeyRail.value,
    keyRailSegments,
  );
  if (selectedRotoKeyRail.peek() !== null
    && (effectiveSelectedRotoKeyRail === null || selectedKeyId.value !== null || selectedKeyIds.value.length > 0)) {
    selectedRotoKeyRail.value = null;
  }
  const orderedRotoLoopClipIds = useMemo(() => [...rotoLoopClips]
    .sort((left, right) => left.placementStart - right.placementStart || left.loopId.localeCompare(right.loopId))
    .map((loopClip) => loopClip.loopId), [rotoLoopClips]);
  const effectiveRotoLoopClipSelection = reconcilePhysicsPaintRotoLoopClipSelection(
    selectedLoopClipIds.value.length > 0 && loopSelectionAnchorId.value !== null && selectedLoopClipId.value !== null
      ? {
        selectedLoopClipIds: selectedLoopClipIds.value,
        anchorLoopClipId: loopSelectionAnchorId.value,
        primaryLoopClipId: selectedLoopClipId.value,
      }
      : null,
    orderedRotoLoopClipIds,
  );
  const effectiveSelectedLoopClipIds = effectiveRotoLoopClipSelection?.selectedLoopClipIds ?? [];
  const effectiveRotoSpacingSelection = reconcilePhysicsPaintRotoSpacingSelection(
    rotoSpacingSelection.value,
    rotoLoopClips
      .filter((loopClip) => loopClip.sourceKeyIds.every((keyId) => rotoKeyRecords.some((record) => record.keyId === keyId)))
      .map((loopClip) => ({ sourceKeyIds: loopClip.sourceKeyIds })),
  );
  // 38.1 D-07: the legacy interpolation settings read MUST be memoized on the
  // same structural inputs (physicPaintVersion + layerId) as the records
  // above — the store getter returns a fresh clone per call, and an unstable
  // identity here defeats the useRotoTimelineModel structural memo, forcing a
  // full signal-graph rebuild on every Studio render.
  const rotoLegacyInterpolationSettings = useMemo(() => launchContext ? physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, activeTrackIdForReads) : undefined, [launchContext?.layerId, activeTrackIdForReads, rotoPhysicalRevision.value, throttledPaintRevision.value, throttledEfxRevision.value]);
  const currentFrame = launchContext?.startFrame ?? 0;
  // UAT-3: persisted operation-result capsule line. An operation publishes its
  // outcome here (survives the operation's own selection aftermath); only a NEW
  // explicit user navigation/selection gesture or the next operation clears it.
  const operationResult = useSignal<string | null>(null);
  const publishOperationResult = useCallback((message: string | null) => {
    operationResult.value = message;
  }, [operationResult]);
  // Single Select All entry point (D-03): shared by the Cmd/Ctrl+A dispatcher
  // branch and the future strip icon (plan 37-04). Store-ordered real-key
  // identities guarantee physical-frame order and real-key-only membership.
  const selectAllRotoKeys = useCallback(() => {
    publishOperationResult(null);
    const orderedRealKeyIds = rotoKeyRecords.map((record) => record.keyId);
    if (orderedRealKeyIds.length === 0) return;
    selectedKeyId.value = null;
    if (launchContext) {
      physicPaintStore.setRotoPhysicalSelection(
        launchContext.layerId,
        studioActiveTrackId(),
        null,
        currentFrame,
      );
    }
    const next = selectAllRotoKeyIds(
      orderedRealKeyIds,
      null,
    );
    rotoSpacingSelection.value = null;
    // 43.6 D-04: Select All is a key selection — it clears the rail set.
    railSetSelection.value = null;
    selectedLoopClipIds.value = [];
    loopSelectionAnchorId.value = null;
    selectedLoopClipId.value = null;
    selectedRotoKeyRail.value = null;
    selectedKeyIds.value = next.selectedKeyIds;
    selectionAnchorKeyId.value = next.anchorKeyId;
    // UI-SPEC status contract: one feedback line per successful invocation,
    // shared by the Cmd/Ctrl+A route and the 37-04 icon route through the
    // same setApplyMessage publisher the bundle's publishStatus uses (36.15
    // D-15 single-owner capsule arbitration). Selection-only gestures
    // (toggle/range/collapse) publish nothing.
    setApplyMessage('All keys selected');
  }, [currentFrame, launchContext, rotoKeyRecords, publishOperationResult]);
  const [, setLastError] = useState<string | null>(null);
  const [applyStatus, setApplyStatus] = useState<ApplyStatus>('idle');
  const [applyMessage, setApplyMessage] = useState<string | null>(null);
  // quick-261023-l35/o3n: the Studio script snapshot lives INSIDE the .mce
  // package when the project is saved (app cache only as the unsaved-project /
  // missing-package fallback). The controller is a plain object in a
  // render-body ref: Preact state setters are identity-stable, and every other
  // port reads through refs, so it is created once (identity-stable deps — no
  // new closure per render, no render-body signal read).
  const studioScriptSnapshotIdentityRef = useRef<StudioScriptSnapshotIdentity | null>(null);
  // quick-261023-o3n: the OPAQUE package capability (`scriptLibraryAuthority`).
  // A plain ref — no signal, no state, no render-body write. It is set from the
  // INCOMING settled launch context before the restore (the launchContextRef
  // still holds the PREVIOUS context at that moment) and refreshed by every
  // project-context republish, so a save-as rebind is followed live.
  const studioScriptSnapshotAuthorityRef = useRef<string | null>(null);
  const studioScriptSnapshotControllerRef = useRef<StudioScriptSnapshotController | null>(null);
  if (studioScriptSnapshotControllerRef.current === null) {
    studioScriptSnapshotControllerRef.current = createStudioScriptSnapshotController({
      getIdentity: () => studioScriptSnapshotIdentityRef.current,
      getWatercolorEvents: () => getRecordedAquarellePayloadTimeline(),
      // The aquarelle store revision is the content fingerprint: it bumps on
      // every record/capture/restore/delete, so a save can never miss a
      // mutation — and a stroke that completes without a bump is the one
      // silent-loss case this signature is chosen to rule out.
      // 64-07 (MED-17): the light is a render setting too — its triple joins
      // the fingerprint (`lightSignature` normalizes absence and the explicit
      // default to one string), so a light change can never serve pixels lit
      // by a superseded light, and a same-value write leaves it identical.
      // quick 261213-tpo (L6): the Solid Bristle tuning bag is a render setting
      // too — its canonical signature joins the fingerprint beside the light.
      getContentSignature: () => `${aquarelleStrokesRevision.peek()}|${lightSignature(documentLight())}|${solidTuningSignature(documentSolidTuning())}`,
      // 261101-o2m (D-05, T-261101-o2m-10): the Draft deferral — the script is
      // committed but the pixels are frozen, so every snapshot write waits for
      // the settle's `markDirty()` (a `.peek()` read: no subscription).
      shouldDeferSave: () => draftPixelsDirty.peek(),
      // Live real-key app frames for the bound track. An empty set disables
      // pruning in the controller (unknown ≠ empty), so a launch whose key
      // records are not loaded yet can never wipe the restored script.
      getLiveFrames: () => {
        const identity = studioScriptSnapshotIdentityRef.current;
        if (!identity) return null;
        const records = physicPaintStore.getRotoRealKeyRecords(identity.layerId, identity.trackId);
        return new Set(records.map((record) => record.appFrame));
      },
      // quick-261026-odd follow-up: scripts follow KEY identity. A restored or
      // retained row may only seed the key it was captured on, never whatever
      // key a rail/bake later placed at that frame number.
      getLiveKeyIds: () => {
        const identity = studioScriptSnapshotIdentityRef.current;
        if (!identity) return null;
        const records = physicPaintStore.getRotoRealKeyRecords(identity.layerId, identity.trackId);
        return new Map(records.map((record) => [record.appFrame, record.keyId]));
      },
      // 261027 UAT round 8: a track's snapshot may only carry strokes its OWN
      // live keys own. Keys of the other tracks are the evidence that a
      // stroke crossed tracks — never write it into this file.
      getForeignKeyIds: () => {
        const identity = studioScriptSnapshotIdentityRef.current;
        if (!identity) return null;
        const document = getEfxPaintDocument(identity.layerId);
        if (!document) return null;
        const foreign = new Set<string>();
        for (const track of document.tracks) {
          if (track.id === identity.trackId) continue;
          for (const record of physicPaintStore.getRotoRealKeyRecords(identity.layerId, track.id)) {
            foreign.add(record.keyId);
          }
        }
        return foreign;
      },
      // 261027: the SESSION side of the same identity law — every recorded
      // stroke stamps the key it was captured on, so a saved timeline can
      // prove ownership on restore instead of trusting a frame number.
      getWatercolorKeyAnchors: () => getAquarelleStrokeKeyAnchors(),
      // 261027 UAT round 4: the per-key durable base rides SNAP v4. Without
      // it, reopening a watercolor key left the base UNKNOWN and every Move
      // publish failed closed ('durable-base-unknown'). Session bases win per
      // keyId; a restored base never overwrites one already pinned this
      // launch (a stroke captured before the restore settled is fresher than
      // the snapshot copy).
      // 261028-k03i: recovered bases never leave the session. A base recorded
      // at the key's first scripted stroke is the only one the file may keep.
      getDurableBases: () => {
        const recovered = aquarelleRecoveredBaseKeyIdsRef.current;
        if (recovered.size === 0) return aquarelleDurableBaseByKeyRef.current;
        const persistable = new Map<string, Uint8Array | null>();
        for (const [keyId, bytes] of aquarelleDurableBaseByKeyRef.current) {
          if (!recovered.has(keyId)) persistable.set(keyId, bytes);
        }
        return persistable;
      },
      seedDurableBases: (bases) => {
        const durableBaseMap = aquarelleDurableBaseByKeyRef.current;
        for (const [keyId, bytes] of bases) {
          if (durableBaseMap.has(keyId)) continue;
          durableBaseMap.set(keyId, bytes === null ? null : new Uint8Array(bytes));
          // A v2 file only carries bases recorded at the first scripted stroke.
          aquarelleRecoveredBaseKeyIdsRef.current.delete(keyId);
        }
      },
      // Read LIVE (never frozen at launch): the controller asks at prepare and
      // restore time, so a save-as rebind retargets the next package write.
      getAuthority: () => studioScriptSnapshotAuthorityRef.current,
      // Status channel: the EXISTING capsule trio — a status without a moving
      // applyStatus is filtered out by the capsule's success arbitration.
      report: (message) => {
        setApplyStatus('error');
        setApplyMessage(message);
        setLastError(message);
      },
      write: (identity, bytes, authority) => ipcStudioScriptSnapshotWrite(
        identity.projectId,
        identity.layerId,
        identity.trackId,
        bytes,
        authority,
      ),
      read: (identity, authority) => ipcStudioScriptSnapshotRead(
        identity.projectId,
        identity.layerId,
        identity.trackId,
        authority,
      ),
      // quick-261023-ors: the delete leg. `cache` is the purge's post-rewrite
      // cleanup; `both` is the rail-deletion cascade. An absent authority
      // deletes the cache only (unsaved project); Rust refuses a stale one.
      remove: (identity, authority, scope) => ipcStudioScriptSnapshotDelete(
        identity.projectId,
        identity.layerId,
        identity.trackId,
        authority,
        scope,
      ),
    });
  }
  const studioScriptSnapshot = studioScriptSnapshotControllerRef.current;
  // quick-261023-l35 Task 3: ONE coalescing subscription lives HERE, never in
  // the controller module. `aquarelleStrokesRevision` is the only input — every
  // record/capture/restore/delete bumps it, so a completed stroke can never be
  // lost silently. The first run is the seed read at mount (no mutation yet).
  // The effect body writes no signal; the controller instance comes from a
  // render-body ref, so the deps are identity-stable.
  useEffect(() => {
    let seedRun = true;
    const disposeSubscription = effect(() => {
      aquarelleStrokesRevision.value;
      if (seedRun) {
        seedRun = false;
        return;
      }
      studioScriptSnapshot.markDirty();
    });
    return () => {
      disposeSubscription();
      // Teardown clears the pending debounce timer; no later write occurs.
      studioScriptSnapshot.dispose();
    };
  }, [studioScriptSnapshot]);
  // quick-261023-ors Task 3: a committed `commitDeleteTrack` must also delete
  // that rail's persisted snapshot. The store calls this ONE registered hook
  // with the committed (layerId, trackId); the factory owns the fail-closed
  // key law and runs `clearBinding` BEFORE dispatching the delete, so no
  // pending debounce / in-flight restore / prepared save can rewrite the key
  // the cascade is about to remove. Registration is identity-stable (the
  // controller instance lives in a ref); teardown unregisters.
  useEffect(() => {
    const cascade = createStudioScriptSnapshotTrackDelete({
      getIdentity: () => studioScriptSnapshotIdentityRef.current,
      getAuthority: () => studioScriptSnapshotAuthorityRef.current,
      clearBinding: () => {
        studioScriptSnapshotIdentityRef.current = null;
        studioScriptSnapshot.bind(null);
      },
      remove: (identity, authority, scope) => ipcStudioScriptSnapshotDelete(
        identity.projectId,
        identity.layerId,
        identity.trackId,
        authority,
        scope,
      ),
      // The EXISTING capsule trio, exactly as the controller's own report.
      report: (message) => {
        setApplyStatus('error');
        setApplyMessage(message);
        setLastError(message);
      },
    });
    _setEfxPaintTrackScriptDeleteCallback(cascade);
    return () => _setEfxPaintTrackScriptDeleteCallback(null);
  }, [studioScriptSnapshot]);
  // 52.1 (warm progress): 0..100 while a blank key's settle gate holds the pen
  // (FRESH_FRAME_WARM_MS); the capsule renders a thin bar so the artist knows
  // when the canvas is released. 0 = idle, 100 = released.
  const warmProgress = useSignal(0);
  // 49-04 (UAT fix): the document fallback is the single authority on open —
  // hydrate the selector mode (and the paper arm's grain controls) from it so
  // the selector, engine, and monitor fond agree before the first click. The
  // launch context carries the document (D-03), so the fallback is available at
  // init time.
  const [settings, setSettings] = useState<PhysicsPaintStudioSettings>(() => {
    const fallback = launchContext?.document?.background?.fallback;
    const initial = fallback ? applyBackgroundFallbackToSettings(fallback) : makeInitialPhysicsPaintStudioSettings();
    // 2026-12-30: a fresh Studio opens on the palette's orange (#ff6633) — land
    // the FG swatch there too instead of the paint store's dark-blue default.
    paintStore.setForeground(initial.color);
    return initial;
  });
  const workflowMode = 'roto' as const;
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);
  const handleSetRightPanelCollapsed = useCallback((collapsed: boolean) => {
    setRightPanelCollapsed(collapsed);
  }, []);
  const playButtonRef = useRef<HTMLButtonElement>(null);
  const historyAvailability = useSignal<PaintHistoryAvailability>({ undo: 0, redo: 0 });
  const [onion, setOnionState] = useState<PhysicsPaintOnionState>(() => ({
    ...DEFAULT_ONION_STATE,
    opacity: Math.round(paintStore.onionSkinOpacity.value * 100),
  }));
  const setOnion = useCallback((next: PhysicsPaintOnionState | ((current: PhysicsPaintOnionState) => PhysicsPaintOnionState)) => {
    setOnionState((current) => {
      const resolved = typeof next === 'function' ? next(current) : next;
      paintStore.onionSkinOpacity.value = resolved.opacity / 100;
      return resolved;
    });
  }, []);
  const resetRotoKeySessionRef = useRef<(options?: { clearClipboard?: boolean }) => void>(() => {});
  const groupFramePaintExecuteRef = useRef<(input: RotoGroupFramePaintExecuteInput) => Promise<boolean>>(async () => false);
  const rotoPersistence = useRotoFramePersistenceCoordinator({
    workflowMode,
    backgroundMode: settings.background,
    launchContext,
    latestFramesRef: latestRotoFramesRef,
    setLaunchContext,
    // 47-01: the coordinator resolves the DOCUMENT's live active track — the
    // launch snapshot is stale after an in-place track switch (row click /
    // add / duplicate), and every paint capture/identity check must target the
    // track the user is actually editing.
    getActiveTrackId: (layerId) => getEfxPaintDocument(layerId)?.activeTrackId ?? '',
    store: {
      // 46-01: the persistence port is track-scoped; the coordinator resolves
      // the launch's ACTIVE track itself, so the port passes it straight through.
      getRotoPhysicalDocument: (layerId, trackId) => physicPaintStore.getRotoPhysicalDocument(layerId, trackId),
      getRotoPhysicalContentRevision: (layerId, trackId) => physicPaintStore.getRotoPhysicalContentRevision(layerId, trackId),
      resolveContentToken: (contentRevision) => resolveContentToken(contentRevision),
      getRotoRealKeyRecord: (layerId, trackId, keyId) => physicPaintStore.getRotoRealKeyRecord(layerId, trackId, keyId),
      getRotoRealKeyRecordByAppFrame: (layerId, trackId, appFrame) => physicPaintStore.getRotoRealKeyRecordByAppFrame(layerId, trackId, appFrame),
      getRotoPhysicalRenderSource: (layerId, trackId, appFrame) => physicPaintStore.getRotoPhysicalRenderSource(layerId, trackId, appFrame),
      updateRotoPhysicalRealKeyPayload: (layerId, trackId, keyId, revision, payload, diagnostics) => physicPaintStore.updateRotoPhysicalRealKeyPayload(layerId, trackId, keyId, revision, payload, diagnostics),
    },
    syncPending: () => resetRotoKeySessionRef.current(),
    getBackgroundMetadata: () => buildRotoBackgroundMetadata(settings),
    // 64-19 (CR-01): the coordinator keys every real-frame cache revision on
    // the document's light, read at call time by the same getter the bakes use.
    getDocumentLight: () => documentLight(),
    // quick 261213-tpo (L6): the tuning sibling — every real-frame cache
    // revision keys on it beside the light, same call-time read.
    getDocumentSolidTuning: () => documentSolidTuning(),
    sendCachePayload: async (payload) => sendPhysicPaintApplyPayload(
      payload,
      bridgeMode === 'Unavailable' ? await detectPhysicsPaintBridgeMode() : bridgeMode,
    ),
    executePhysicalEdit: (executeInput) => groupFramePaintExecuteRef.current(executeInput),
    // quick-261112: the coordinator's only messages are the reference-loader
    // cache notices ("Cache loaded at frame X…") — informational, so they also
    // clear a stale error tone instead of inheriting it.
    setApplyMessage: (message) => { setApplyMessage(message); setApplyStatus('idle'); },
    // 261029-lsr (D-03): the capture gate's epoch is the live script revision —
    // a `peek` read inside a callback (no subscription, no render-body read).
    getScriptEpoch: () => aquarelleStrokesRevision.peek(),
  });
  const rotoEditBuffer = rotoPersistence.editBuffer;
  const rotoEditableFramesRef = useRef<number[]>(rotoEditBuffer.editableFrames);
  rotoEditableFramesRef.current = rotoEditBuffer.editableFrames;
  const rotoPreviewFramesRef = { get current() { return rotoEditBuffer.bufferRef.current.previewFrames; }, set current(frames) { rotoEditBuffer.replacePreviewFrames(frames); } };
  const dirtyRotoFramesRef = { get current() { return rotoEditBuffer.bufferRef.current.dirtyFrames; }, set current(frames) { rotoEditBuffer.replaceDirtyFrames(frames); } };
  const [shortcutsVisible, setShortcutsVisible] = useState(false);
  const pendingRotoKeyActionMessageRef = useRef<string | null>(null);
  const pendingFrameSyncRef = useRef<number | null>(null);
  // D-02 amendment (audible scrub): true while the ruler scrub gesture is armed
  // (past the 4px threshold). navigateToSyncedPhysicalFrame routes the audio
  // funnel to scrub (audible snippet) vs seek (silent re-anchor) by this flag.
  const scrubActiveRef = useRef(false);
  // I-09 belt: a scrub that never fired onScrubEnd (pointer capture lost,
  // a throw in the release seek) used to leave scrubActiveRef armed forever —
  // every later frame click was swallowed into scrub-only mode. A window-level
  // pointerup/pointercancel always disarms the flag; onScrubEnd remains the
  // braces that fires the release-settle navigation.
  useEffect(() => {
    const disarm = () => { scrubActiveRef.current = false; };
    window.addEventListener('pointerup', disarm);
    window.addEventListener('pointercancel', disarm);
    return () => {
      window.removeEventListener('pointerup', disarm);
      window.removeEventListener('pointercancel', disarm);
    };
  }, []);
  // G-52-9 drag-gate: non-null ONLY while the ruler scrub gesture is armed.
  // The strip's playhead bar subscribes to this feed as a narrow leaf — during
  // a drag it is the ONLY UI that moves. No startFrame propagation, no flush,
  // no canvas repaint, no selection reseed, and no main-window frame sync run
  // mid-drag; the full settle navigation fires once on release (onScrubEnd).
  const rotoScrubFrameSignal = useSignal<number | null>(null);
  // Release settle catch-up: the scrub feed stays sticky at the final dragged
  // frame so the playhead never jumps back to the drag origin while the
  // release navigation's startFrame propagation is in flight. Once the
  // propagated startFrame matches the feed they render identically, and the
  // feed clears here with zero visual change.
  useEffect(() => {
    const scrubFrame = rotoScrubFrameSignal.peek();
    if (scrubFrame !== null && launchContext?.startFrame === scrubFrame) {
      rotoScrubFrameSignal.value = null;
    }
  }, [launchContext?.startFrame, rotoScrubFrameSignal]);
  const resetRotoNavigationForLaunchRef = useRef<(settings: PhysicPaintRotoPlaybackSettings) => void>(() => {});
  const acceptRotoScriptBrushRef = useRef<() => void>(() => {});
  const prepareRotoScriptTargetRef = useRef<(source: RotoScriptSourceSnapshot) => Promise<RotoScriptPhysicalTarget | null>>(async () => null);
  // quick 261124-0l5: Apply = PASTE. The ports object below is built BEFORE
  // the script-record seam, so the paste implementation is late-bound here
  // (the prepareRotoScriptTargetRef precedent) and read at call time.
  const recordAquarelleScriptPasteRef = useRef<RotoScriptPasteAquarelleScriptPort | null>(null);
  // Quick 261023-cxc: Duplicate's script path navigates through the SAME
  // coordinator every other navigation uses. The keyUtilities literal is an
  // ARGUMENT to that coordinator call, so it cannot reference the returned
  // requestNavigation — the port is late-bound here right after the call.
  const requestDuplicateNavigationRef = useRef<(frame: number) => Promise<boolean>>(async () => false);
  const promoteRotoPaintTargetRef = useRef<(source: {
    appFrame: number;
    selectionKind: 'real-key' | 'generated-interpolation' | 'empty';
    source: RotoPaintPromotionSource;
  }) => Promise<RotoPaintPromotionResult>>(async () => ({ ok: false, error: ROTO_AUTO_KEY_PROMOTION_ERROR }));
  const pendingFirstPaintTargetRef = useRef<PendingRotoFirstPaintTarget | null>(null);
  // Quick 261019-mj2 Task 3: TRUE while a pointer/button self-promotion owns the
  // canvas warm-up. It exempts ONLY `rotoInputDisabled` from `mutationLocked`
  // so the fast second stroke keeps flowing while the physical edit settles.
  const autoKeyPromotionPaintExempt = useSignal(false);
  // Quick 261019-mj2 UAT: the promotion's generic failure copy hid WHY the key
  // could not be created. Record the last status message published by the
  // timeline/coordinator seam and surface it as the LOG diagnostic.
  const lastRotoStatusMessageRef = useRef<string | null>(null);
  const aquarelleResetSheetRef = useRef<(() => void) | null>(null);
  // 2026-11-23: the live layer's sheet-adoption seam. A re-render (Apply, a
  // script edit, the artist's manual rebake) hands its bake's EXACT sheet
  // here, so the live engine holds the committed base again — painting over
  // it blends and picks up with no stroke replay and no per-paint rebake.
  const aquarelleAdoptSheetRef = useRef<
    ((frame: number, sheet: SheetSnapshot) => boolean) | null
  >(null);
  // 261029-lsr: the SAME capture a settled stroke runs. A tile-history undo/redo
  // leaves the sheet holding exactly the post-command image, so it is snapshotted
  // into the frame cache instead of being re-derived by a re-bake.
  const aquarelleCaptureFrameRef = useRef<(
    playFrame: number,
    snapshot: () => HTMLCanvasElement | null,
    captureTrackId?: string,
  ) => void>(() => {});
  // 261027 UAT round 6: the pin is per (track, frame). Two tracks share frame
  // numbers, so a frame-only pin let track B's sheet merge over track A's base
  // after a switch.
  const aquarelleMergeBaseRef = useRef<{ appFrame: number; trackId: string; base: RenderedFramePayload | null } | null>(null);
  // 261026 ordinary-key durable base (watercolor-loop-render-split run 3):
  // `aquarelleMergeBaseRef` is per SHEET session and is deliberately cleared on
  // every frame change, but a script edit later in the SAME launch (Move/Apply,
  // even after navigating away and back) still needs the key's PRE-SCRIPT cache
  // as its multiply base. This launch-scoped map pins that base per ordinary
  // keyId. A `null` entry is a KNOWN empty base (blank promotion); a MISSING
  // entry is UNKNOWN and the script publish fails closed rather than replacing
  // pixels that may carry scriptless cached paint.
  // 261027 UAT round 4: the base is a property of the KEY, not the launch —
  // it now rides the SNAP v4 durable-base section and is seeded back by every
  // successful restore, so Move works after a Studio reopen.
  const aquarelleDurableBaseByKeyRef = useRef<Map<string, Uint8Array | null>>(new Map());
  // 261029-lsr: mutationId -> the ONE script edit id that undoes this stroke
  // (P3 — a stroke undone twice reuses this id, so the 10-entry ledger is not
  // consumed by repeated Cmd+Z on the same stroke).
  const aquarelleStrokeEditIdsRef = useRef<Map<number, number>>(new Map());
  // 261028-k03i: keyIds whose base was RECOVERED (inverted out of the display),
  // not recorded at the key's first scripted stroke. A recovered base is
  // session-only — it is filtered from the snapshot save so a mistake can never
  // become the file's truth on the next reopen (the k03c–k03h inversion could
  // forge a base out of the script's own wash fringe).
  const aquarelleRecoveredBaseKeyIdsRef = useRef<Set<string>>(new Set());
  // WR-01: a stack run's fresh durable-base pins are STAGED here at bake time —
  // the bytes are copied from the PRE-RUN picture before the publication can
  // overwrite the payload — and land in the live map only from
  // `recordRailKeyScripts`, i.e. after the controller's single commit
  // succeeded. A refused bake or a pre-commit abort therefore leaves no pin
  // and no snapshot dirty state behind.
  const pendingStackedScriptBasePinsRef = useRef<Map<string, {
    readonly resolution: Extract<ScriptBaseResolution, { ok: true }>;
    readonly appFrame: number;
  }>>(new Map());
  const recordAquarelleOrdinaryDurableBaseRef = useRef<(appFrame: number) => void>(() => {});
  // A replaced launch is a different document/session: a pinned base from the
  // previous launch must never composite into it. The launch key lets the
  // pre-publish snapshot restore seed the map WITHOUT this effect wiping it
  // moments later (the restore runs before launchContext publishes).
  const aquarelleDurableBaseLaunchKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const launchKey = `${launchContext?.operationId ?? ''}:${launchContext?.layerId ?? ''}`;
    if (aquarelleDurableBaseLaunchKeyRef.current === launchKey) return;
    aquarelleDurableBaseLaunchKeyRef.current = launchKey;
    aquarelleDurableBaseByKeyRef.current = new Map();
    aquarelleRecoveredBaseKeyIdsRef.current = new Set();
    pendingStackedScriptBasePinsRef.current = new Map();
    // 261027-k6j — the Script switch is session state; every Studio launch
    // starts On.
    resetAquarelleScriptRecording();
  }, [launchContext?.operationId, launchContext?.layerId]);
  // 261019-mj2 cache-loss: the aquarelle sheet lives outside the engine-1
  // stroke/capture queues, so the close/save flush gate cannot see its paint.
  // The sheet records its own dirty state; the close gate must consult it or a
  // wet sheet closes without ever being captured (blank key persisted).
  const aquarelleSheetHasPaintRef = useRef(false);
  // 261028-k03 D2: a Lift on a committed frame punches the cached composite and
  // commits it through the physical-edit transaction. Only ONE erase may be in
  // flight (each one owns a canvas pair it hands to the transaction); further
  // Lifts queue in order here — never drop one, or its recorded event survives
  // without a punch and a later Apply resurrects the erased pixels.
  const aquarelleLiftEraseInFlightRef = useRef(false);
  const aquarelleLiftErasePendingRef = useRef<Array<{
    frame: number;
    trackId: string;
    keyId: string;
    scripted: boolean;
    willPinBase: boolean;
    recoverBase: boolean;
    stroke: AquarelleStroke;
    /** 261028-k03h: the engine's own dabs for THIS queued stroke. */
    engineDabs?: readonly LiftDab[];
  }>>([]);
  // 261028-k03c D4/T-k03c-03: ONE recovery attempt per key per session. A key
  // whose base failed validation is refused at the preflight for the rest of
  // the session — never re-baked on every gesture (the bake is multi-second).
  // SESSION-LIFETIME by policy: never cleared on frame/track change.
  const aquarelleLiftRecoveryFailedRef = useRef<Set<string>>(new Set());
  // 261028-k03c D7/T-k03c-04: the (frame, trackId) whose automatic settle
  // captures must be fenced while a lift transaction is in flight. Set before
  // the punch, cleared in finish(); a later capture always runs.
  const aquarelleLiftEraseTargetRef = useRef<{ frame: number; trackId: string } | null>(null);
  // Captures can suspend on the auto-key promotion before they enqueue. The
  // save/close flush must wait for those enqueues, otherwise it drains an empty
  // queue and the sheet's pixels are serialized as the blank key payload.
  const aquarelleCapturesInFlightRef = useRef<Set<Promise<void>>>(new Set());
  // SAVE PATH (261026-nvq): the live aquarelle sheet factory registered by the
  // mounted layer (declared with the ledger port above; ref-only).
  const syncPendingRotoFrames = useCallback(() => {
    resetRotoKeySessionRef.current({ clearClipboard: false });
  }, []);
  const physicalEditCoordinatorRouteRef = useRef<{ consumeBridgeApplyResult: (detail: PhysicPaintApplyResult | null | undefined) => 'ignore' | 'mismatch' | 'accepted' } | null>(null);
  const playbackSettingsRouteRef = useRef<{ consumeBridgeApplyResult: (detail: PhysicPaintApplyResult | null | undefined) => boolean } | null>(null);
  const applyResultController = usePhysicsPaintApplyResultController({
    bridgeMode,
    general: { pendingKeyActionMessageRef: pendingRotoKeyActionMessageRef, setApplyStatus, setApplyMessage, setLastError },
    physicalEditCoordinator: { consumeBridgeApplyResult: (detail) => physicalEditCoordinatorRouteRef.current?.consumeBridgeApplyResult(detail) ?? 'ignore' },
    playbackSettings: { consumeBridgeApplyResult: (detail) => playbackSettingsRouteRef.current?.consumeBridgeApplyResult(detail) ?? false },
    timeout: {
      onTimeout: (message) => {
        setApplyStatus('error');
        setApplyMessage(message);
        setLastError(message);
        pendingRotoKeyActionMessageRef.current = null;
      },
    },
  });
  const {
    activeOperationIdRef,
    pendingApplyRef,
  } = applyResultController;
  const projectCanvasWidth = launchContext?.width ?? DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH;
  const projectCanvasHeight = launchContext?.height ?? DEFAULT_PHYSICS_PAINT_CANVAS_HEIGHT;
  const workingCanvasSize = getPhysicsPaintWorkingSize(projectCanvasWidth, projectCanvasHeight);
  const canvasWidth = workingCanvasSize.width;
  const canvasHeight = workingCanvasSize.height;
  // quick 261124-tje: the fresh-session brush-bag landing is ONE-SHOT across
  // canvas resizes (a ref, never state — Preact signals only).
  const brushDefaultsLandedRef = useRef(false);
  // quick 261116-inu / Task 8: the displayed layer height is the ONE scale the
  // px size readouts map against (aquarellePaintSizePx). The setter is
  // compare-then-write and the dep is the numeric height, so this effect never
  // loops.
  useEffect(() => {
    setAquarelleWorkingHeight(canvasHeight);
    setAquarelleWorkingWidth(canvasWidth);
  }, [canvasHeight, canvasWidth]);
  const paperTextureScale = canvasWidth / projectCanvasWidth;
  const canvasKey = `${canvasWidth}x${canvasHeight}`;
  const { canvasMounted, setCanvasMounted } = usePhysicsPaintEngineLifecycle({
    canvasKey,
    clearExternalState: () => {
      pendingFrameSyncRef.current = null;
      pendingFirstPaintTargetRef.current = null;
    },
  });
  const previewFps = launchContext?.fps && launchContext.fps > 0 ? launchContext.fps : 12;
  const initialRotoPlaybackSettings = launchContext?.rotoPlayback ?? {
    loop: false,
    fps: Math.max(1, Math.min(60, previewFps)),
  };
  const rotoPhysicalCapacity = launchContext ? physicPaintStore.getRotoPhysicalCapacity(launchContext.layerId, studioActiveTrackId()) : 1;
  // v2.0.1 UAT: the visible timeline is the DOCUMENT extent, not the active
  // track's own capacity — selecting a shorter track must not shrink the
  // ruler. Tracks that were never launched report the MAX sentinel, so they
  // are ignored instead of blowing the ruler up to the capacity ceiling.
  const rotoTimelineCapacity = (() => {
    if (!launchContext) return rotoPhysicalCapacity;
    let capacity = rotoPhysicalCapacity;
    for (const track of getEfxPaintDocument(launchContext.layerId)?.tracks ?? []) {
      const trackCapacity = physicPaintStore.getRotoPhysicalCapacity(launchContext.layerId, track.id);
      if (trackCapacity !== PHYSIC_PAINT_MAX_APPLY_FRAMES && trackCapacity > capacity) capacity = trackCapacity;
    }
    return capacity;
  })();
  // 47 close-out UAT round 9: the lane's cached-frame fills are track-scoped —
  // reseed the ref SYNCHRONOUSLY when the active track changes, before the
  // model below reads it. The post-render reseed effect let the previous
  // track's cells paint for one render (the stale-keys flash the user saw).
  // Guarded compare-then-write; refs never notify.
  //
  // studio-realm-divergence (nature: contract): reseed on a STRUCTURAL
  // revision change too. A move/cut/paste rewrites a track's frames with no
  // active-track change, so the track-switch-only guard kept the pre-move
  // frames and they painted as green phantom cells beside the landed keys.
  if (launchContext?.layerId) {
    const activeTrackIdNow = studioActiveTrackId();
    if (latestRotoFramesTrackRef.current !== activeTrackIdNow
      || latestRotoFramesRevisionRef.current !== rotoPhysicalRevision.value) {
      const physicalDocument = physicPaintStore.getRotoPhysicalDocument(launchContext.layerId, activeTrackIdNow);
      if (physicalDocument) {
        // debug studio-reopen-empty-boot: reseed is a SEED — same tolerance as
        // the launch seed (a residual unreadable frame is missing content).
        latestRotoFramesRef.current = recordsAsRuntimeFramesToleratingReferences(physicalDocument, documentLight(), documentSolidTuning());
        latestRotoFramesTrackRef.current = activeTrackIdNow;
        latestRotoFramesRevisionRef.current = rotoPhysicalRevision.value;
      }
    }
  }
  const rotoTimelineModel = useRotoTimelineModel({
    cachedRotoFrames: latestRotoFramesRef.current,
    interpolationSettings: rotoLegacyInterpolationSettings,
    currentFrame,
    rotoKeyRecords,
    rotoInterpolationState,
    capacity: rotoTimelineCapacity,
    selectedKeyId: selectedKeyId.value,
    incomingInterpolationBreakKeyIds: rotoIncomingInterpolationBreakKeyIds,
    rotoLoopClips,
    rotoParentEndExclusive: launchContext ? physicPaintStore.getRotoPhysicalCapacity(launchContext.layerId, studioActiveTrackId()) : 0,
  });
  // quick-261026-odd (run-4 fix): `useRotoTimelineModel` recreates its WHOLE
  // signal graph whenever a structural input changes. The Studio's gate
  // computeds are created once (useComputed), and a Computed keeps whatever
  // sources its last evaluation registered — the RETIRED graph after a
  // rebuild. Those signals never change again, so the gate is never notified
  // and freezes at its last value (native run 4: a scripted frame's `true`
  // survived navigation onto a scriptless Motion rail cell). A Studio-owned
  // generation signal is bumped after every swap; the gates read it so their
  // next evaluation re-registers on the LIVE graph (post-render — the latest
  // closure — never on a stale one).
  const rotoModelGeneration = useSignal(0);
  useEffect(() => {
    rotoModelGeneration.value += 1;
  }, [rotoTimelineModel]);
  const loopResolutionContext = rotoTimelineModel.loopResolutionContext.value;
  // The single canonical cross-type rail ordering authority (D-01): gestures,
  // copy, and focus all consume this same ordered identity list.
  const orderedRailSetIdentities = useMemo(
    () => deriveRailSetOrder({
      keyRailSegments,
      loopRanges: loopResolutionContext?.ranges ?? [],
    }),
    [keyRailSegments, loopResolutionContext],
  );
  // 43.6 D-01 Pitfall 2: the set reconciles against the fresh canonical
  // ordering on every render — an accepted physical revision, the
  // Interpolation Off/On toggle, or any external edit that deletes/retimes a
  // member clears the invalid set instead of inventing a fallback scope
  // (UI-SPEC M1 error). Same render-phase pattern as effectiveSelectedRotoKeyRail.
  const effectiveRailSetSelection = reconcileRailSetSelection(
    railSetSelection.value,
    orderedRailSetIdentities,
  );
  if (railSetSelection.peek() !== null && effectiveRailSetSelection === null) {
    railSetSelection.value = null;
  }
  // 43.6-08 (quick 260820-bjw fix): the ONE shared dynamic-scope classifier.
  // A single rail selected via plain click is a set of one (43.6 Solo
  // precedent); the active multi-rail set wins. Copy/Duplicate/Paste routing,
  // availability, and the strip overlay all consume this same authority.
  const effectiveRailSetMembers = useMemo(
    () => deriveEffectiveRailSetMembers(
      effectiveRailSetSelection,
      effectiveSelectedRotoKeyRail?.firstKeyId ?? null,
      effectiveSelectedLoopClipIds,
    ),
    [effectiveRailSetSelection, effectiveSelectedRotoKeyRail, effectiveSelectedLoopClipIds],
  );
  // 58-05 (D-03): the ONE key-rail anchor rule. Modifier gestures null the
  // single-rail selection but populate the set, so the Selected Key Rail
  // inspector must fall back to the first ordered member when it is a Key
  // Rail. The WorkflowStrip bundle and the inspector memo read this same const.
  const railSetAnchorKeyRailId = effectiveRailSetMembers[0]?.kind === 'key-rail'
    ? effectiveRailSetMembers[0].firstKeyId
    : null;
  const hasEffectiveRailSetScope = effectiveRailSetMembers.length > 0;
  // 43.6-03: the explicit set members in Plan 01 canonical order, resolved to
  // the exact segment keyIds the resolver validates (D-17 — membership is
  // never re-derived in the view; the strip consumes this list opaquely).
  const railSetMoveMembers = useMemo<readonly PhysicPaintRailSetMoveMember[]>(() => {
    const members = effectiveRailSetSelection?.members ?? [];
    const resolved: PhysicPaintRailSetMoveMember[] = [];
    for (const member of members) {
      if (member.kind === 'key-rail') {
        const segment = keyRailSegments.find((candidate) => candidate.firstKeyId === member.firstKeyId);
        if (segment) {
          resolved.push({ kind: 'key-rail', firstKeyId: segment.firstKeyId, keyIds: segment.keyIds });
        }
      } else {
        resolved.push({ kind: 'loop', loopId: member.loopId });
      }
    }
    return resolved;
  }, [effectiveRailSetSelection, keyRailSegments]);
  const timelineOccupiedRotoFrames = rotoTimelineModel.occupiedRotoFrames.value;
  const timelineSavedRotoFrames = rotoTimelineModel.savedRotoFrames.value;
  const timelineCachedRotoFrames = rotoTimelineModel.cachedRotoFrames.value;
  const currentPhysicalCell = rotoTimelineModel.currentCell.value;
  const currentFrameSelectionKind = currentPhysicalCell.kind === 'real'
    ? 'real-key' as const
    : currentPhysicalCell.kind === 'generated'
      ? 'generated-interpolation' as const
      : 'empty' as const;
  const currentCellKeyId = currentPhysicalCell.kind === 'real' ? currentPhysicalCell.keyId : null;
  const currentCellKind = currentPhysicalCell.kind;
  // quick-261026-odd (empty-script gate): ONE key context for every script
  // gate. Built from the O(1) physical projection — never from the display
  // source — so ownership, Move and hydration always name the SAME key.
  const resolveStudioScriptCell = useCallback((frame: number): FrameScriptCell | null => {
    const launch = launchContextRef.current;
    if (!launch) return null;
    const cell = physicPaintStore.getRotoPhysicalProjection(launch.layerId, studioActiveTrackId())?.cells[frame];
    if (!cell) return null;
    return cell.kind === 'real'
      ? { kind: cell.kind, keyId: cell.keyId }
      : { kind: cell.kind, keyId: null };
  }, []);
  // quick-261026-odd follow-up: Water color's Select/Move is bound to the
  // CURRENT key's script, never the session. The tool rail has no frame prop,
  // so the Studio owns this frame-scoped gate and passes it down. Painting a
  // stroke on a rail/empty key creates its script and re-enables Select.
  const watercolorMoveAvailable = useComputed(() => {
    void aquarelleStrokesRevision.value;
    // quick-261026-odd (run-4 fix): re-bind after a timeline-graph rebuild.
    // A computed registered on the retired graph is never notified again and
    // freezes — the run-4 stale `true` on a scriptless rail cell.
    void rotoModelGeneration.value;
    const cell = rotoTimelineModel.currentCell.value;
    if (cell.kind !== 'real') return false;
    // Fail closed on identity, in the SAME key context the owner resolver
    // uses: the frame must still be a real key cell in the O(1) projection.
    // A script left behind by a deleted or replaced key never re-opens Select.
    const scriptCell = resolveStudioScriptCell(cell.appFrame);
    if (scriptCell === null || scriptCell.kind !== 'real' || scriptCell.keyId === null) return false;
    return hasAquarelleScriptForFrame(cell.appFrame);
  });
  // 261028-k03h: the Raster header action's enablement. It used to read the
  // PUBLISHED lock signal, which only refreshes on explicit seams — a key
  // whose script landed through a promotion or a restore after the last
  // publish stayed greyed ("This key has no script to raster") even though
  // its script exists. Resolve LIVE for the key the Studio edits; the click
  // handler runs the identical resolver, so enablement and action agree.
  const rasterKeyOwner = useComputed(() => {
    void aquarelleStrokesRevision.value;
    void rotoModelGeneration.value;
    void efxPaintVersion.value;
    const cell = rotoTimelineModel.currentCell.value;
    return resolveFrameScriptOwner(cell.appFrame, resolveStudioScriptCell(cell.appFrame));
  });
  // quick-261101-f5v (D-01/D-02): the Raster action's rail target. A selected
  // key rail OR a selected Loop Clip rail retargets the action at that rail's
  // real keys — the two rail families the timeline paints as an orange
  // selection line. A key rail owns `keyIds` directly; a Loop Clip rail cycles
  // its `sourceKeyIds`, so those are the keys to raster (the repeats render
  // the same pixels). Rail sets are not a rail selection and never target.
  //
  // The two selections are read FIRST so the no-rail case subscribes to
  // nothing but the selections, never to stroke revisions. Frames resolve
  // through the PHYSICAL projection, never the display source, and the rail
  // stays in rail mode even when its frames do not resolve (the leaf shows the
  // empty-rail reason rather than falling back to the key scope). The loop
  // clips are read from the STORE inside the callback: a render-scoped array
  // captured by a once-created computed would freeze at the first render.
  const rasterRailTarget = useComputed<RasterRailTarget | null>(() => {
    const keyRail = selectedRotoKeyRail.value;
    const loopRailId = selectedLoopClipId.value;
    if (keyRail === null && loopRailId === null) return null;
    const launch = launchContextRef.current;
    if (launch === null) return null;
    void aquarelleStrokesRevision.value;
    void rotoModelGeneration.value;
    void efxPaintVersion.value;
    void rotoPhysicalRevision.value;
    const trackId = studioActiveTrackId();
    const framesByKeyId = physicPaintStore
      .getRotoPhysicalProjection(launch.layerId, trackId)
      ?.framesByKeyId;
    const framesFromKeyIds = (keyIds: readonly string[]) => [
      ...new Set(
        keyIds
          .map((keyId) => framesByKeyId?.get(keyId))
          .filter((frame): frame is number => typeof frame === 'number' && Number.isFinite(frame)),
      ),
    ].sort((left, right) => left - right);
    const loopRail = loopRailId === null
      ? null
      : physicPaintStore
        .getRotoPhysicalLoopClips(launch.layerId, trackId)
        .find((clip) => clip.loopId === loopRailId) ?? null;
    const frames = keyRail !== null
      ? framesFromKeyIds(keyRail.keyIds)
      : framesFromKeyIds(loopRail?.sourceKeyIds ?? []);
    return {
      kind: keyRail !== null ? 'key-rail' : 'loop-rail',
      railId: keyRail !== null ? keyRail.firstKeyId : loopRailId!,
      frames,
      hasScript: frames.some((frame) => hasAquarelleScriptForFrame(frame)),
    };
  });
  // 261029-lsr: the force-re-render escape hatch. Enabled only for a frame that
  // OWNS A PAINT SCRIPT — a lift-only script bakes a blank sheet over raster
  // pixels (the P8 ownership law), so it is never offered there.
  const rebakeScriptAvailable = useComputed(() => {
    void aquarelleStrokesRevision.value;
    void rotoModelGeneration.value;
    const cell = rotoTimelineModel.currentCell.value;
    if (cell.kind !== 'real') return false;
    const scriptCell = resolveStudioScriptCell(cell.appFrame);
    if (scriptCell === null || scriptCell.kind !== 'real' || scriptCell.keyId === null) return false;
    return hasAquarellePaintScriptForFrame(cell.appFrame);
  });
  // DEV-only: the gate's OWN frame context, read by the owner-resolve report.
  // The report's resolve `frame` is the resolver target; this is the frame
  // the gates actually evaluate (the two can differ during navigation).
  const gateDiagnosticsRef = useRef<() => { frame: number; cellKind: string; hasWatercolor: boolean }>(
    () => ({ frame: 0, cellKind: 'none', hasWatercolor: false }),
  );
  if (import.meta.env.DEV) {
    gateDiagnosticsRef.current = () => {
      const gateFrame = rotoTimelineModel.currentCell.peek().appFrame;
      const gateCell = resolveStudioScriptCell(gateFrame);
      return {
        frame: gateFrame,
        cellKind: gateCell?.kind ?? 'none',
        hasWatercolor: hasAquarelleScriptForFrame(gateFrame),
      };
    };
  }
  // quick-261026-odd follow-up: a derived cell has no key script by
  // construction. Release the owner so a Motion/Static/Reveal rail cell can
  // never keep the script owner alive through leftover session data.
  useEffect(() => {
    if (currentCellKind === 'real') return;
    clearFrameScriptOwner();
  }, [currentCellKind]);
  const [rotoScriptNavigationLocked, setRotoScriptNavigationLocked] = useState(false);
  // 261027-klx: the app-owned preview base (the cached key's paint, rendered by
  // AquarelleCachedBaseLayer) replaces every engine-1 preview-base reference.
  const { cachedRotoReferenceUrl, cachedRotoRepaintBaseFrame, setCachedRotoReferenceUrl, setCachedRotoRepaintBaseFrame, clearCachedRotoReferenceUrl, resetCachedRotoReference, findCachedRotoDisplayFrame, loadCachedRotoReferenceFrame, previewBasePort } = rotoPersistence.reference;
  const cachedRotoReferenceUrlRef = useRef(cachedRotoReferenceUrl);
  const cachedRotoRepaintBaseFrameRef = useRef(cachedRotoRepaintBaseFrame);
  cachedRotoReferenceUrlRef.current = cachedRotoReferenceUrl;
  cachedRotoRepaintBaseFrameRef.current = cachedRotoRepaintBaseFrame;
  // debug-watercolor-loop-render-split (DEV ONLY): one read-only display
  // sample — render-source kind/key, the accepted display payload's digest,
  // and the merge/repaint base. Refs + store reads only; never subscribes the
  // Studio body and never throws into the paint pipeline.
  const captureAquarelleRenderSplitDisplay = useCallback((
    event: string,
    appFrame: number,
    extra: Record<string, unknown> = {},
    baseFrame?: RenderedFramePayload | null,
  ) => {
    if (!import.meta.env.DEV) return;
    try {
      const launch = launchContextRef.current;
      const trackId = studioActiveTrackId();
      const document = launch ? physicPaintStore.getRotoPhysicalDocument(launch.layerId, trackId) : null;
      const contentRevision = launch ? physicPaintStore.getRotoPhysicalContentRevision(launch.layerId, trackId) : null;
      const source = launch ? physicPaintStore.getRotoPhysicalRenderSource(launch.layerId, trackId, appFrame) : null;
      const cellKind = launch
        ? physicPaintStore.getRotoPhysicalProjection(launch.layerId, trackId)?.cells[appFrame]?.kind ?? 'none'
        : 'no-launch';
      const display = findCachedRotoDisplayFrame(appFrame);
      const repaintBase = cachedRotoRepaintBaseFrameRef.current;
      recordAquarelleRenderSplitEvent(event, {
        appFrame,
        launchOperationId: launch?.operationId ?? null,
        launchStartFrame: launch?.startFrame ?? null,
        trackId,
        cellKind,
        documentRevision: document?.revision ?? null,
        contentRevision,
        renderSource: source === null
          ? null
          : source.kind === 'real'
            ? { kind: source.kind, keyId: source.keyId, cacheRevision: source.cacheRevision }
            : source.kind === 'generated'
              ? {
                  kind: source.kind,
                  leftKeyId: source.leftKeyId,
                  rightKeyId: source.rightKeyId,
                  cacheRevision: source.cacheRevision,
                  cycleOffset: source.cycleOffset ?? null,
                }
              : { kind: source.kind, loopId: source.loopId },
        displayFrame: summarizeRenderedFrame(display),
        repaintBase: summarizeRenderedFrame(repaintBase),
        referenceUrlPresent: cachedRotoReferenceUrlRef.current !== null,
        ...(baseFrame !== undefined ? { baseFrame: summarizeRenderedFrame(baseFrame), basePresent: baseFrame !== null } : {}),
        ...extra,
      }, {
        displayInk: display?.bytes ?? null,
        ...(baseFrame !== undefined ? { baseInk: baseFrame?.bytes ?? null } : {}),
      });
    } catch (error) {
      recordAquarelleRenderSplitEvent('probe-error', {
        event,
        appFrame,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }, [findCachedRotoDisplayFrame]);
  const rotoScript = useRotoScriptClipboardController({
    // 3.6 (261027-klx): the clipboard keys its accepted-target WeakMap by the
    // port object, so it must read the ONE memoized ledger port — never an
    // engine instance that changes identity.
    getEngine: () => rotoMutationPort,
    getSource: () => ({
      selectionKind: currentFrameSelectionKind,
      layerId: launchContext?.layerId ?? null,
      keyId: currentPhysicalCell.kind === 'real' ? currentPhysicalCell.keyId : null,
      appFrame: currentFrame,
    }),
    getMotion: () => ({
      deformation: launchContext ? physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, trackIdOfLaunch(launchContext)).deform : 0,
      position: launchContext ? physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, trackIdOfLaunch(launchContext)).position : 0,
      rotation: launchContext ? physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, trackIdOfLaunch(launchContext)).rotation ?? 0 : 0,
      scale: launchContext ? physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, trackIdOfLaunch(launchContext)).scale ?? 0 : 0,
    }),
    getPublicationIdentity: () => launchContext ? {
      operationId: launchContext.operationId,
      layerId: launchContext.layerId,
      cachedBase: cachedRotoRepaintBaseFrame,
      background: buildRotoBackgroundMetadata(settings),
    } : null,
    prepareTarget: (source) => prepareRotoScriptTargetRef.current(source),
    flushSourcePublication: (appFrame) => rotoPersistence.flushLivePixels(appFrame),
    // SAVE PATH (261026-nvq): the live aquarelle sheet for the Save Script
    // thumbnail. Read eagerly by the clipboard port (the sheet is frame-scoped),
    // gated by the SAME predicate as the cache capture (quick-261109-uj0: the
    // shared gate, never a duplicated floor) so a blank/cleared sheet can never
    // become a blank row — the engine canvas stays the source.
    captureAquarelleCanvas: () => {
      const canvas = aquarelleSnapshotRef.current?.() ?? null;
      if (!canvas) return null;
      return passesAquarelleCaptureInkGate(measureAquarelleCanvasInk(canvas)) ? canvas : null;
    },
    // 261018: aquarelle Apply — replay through the fluid engine and publish
    // the wash onto the target key (engine-1 draws only the guide line).
    applyAquarelleEvents: async ({ events, target, onProgress, settle, onFailure }) => {
      const bgMeta = buildRotoBackgroundMetadata(settings);
      // 261029-bks: the helper fires its callback before returning, so the
      // publish closure below always reads the populated record.
      let bakeDiagnostics: AquarelleApplyDiagnostics | null = null;
      return applyAquarelleEventsToKey({
        events,
        target,
        // 261123-pee (HOLD-WET): the end-settle law rides the shared Apply
        // path unchanged — the wet settle for Apply and the re-render.
        settle,
        // dup-hidden-marker-divergence (work item a): the bake's failure
        // detail reaches the Apply capsule; the publish closure below adds
        // its own precise refusal reason through the same seam.
        onFailure,
        onStrokeFed: onProgress,
        onDiagnostics: (diagnostics) => {
          bakeDiagnostics = diagnostics;
        },
        // 2026-11-23: adopt the bake's EXACT sheet into the live engine. The
        // artist's re-render is the manual base rebuild; painting on it then
        // blends and picks up with no stroke replay and no per-paint rebake.
        // quick 261217-s2u (acceptance 8): a frame holding a photo placement
        // re-renders from the script; skip the live sheet adoption so the next
        // capture merge starts from the baked key (pickup parity).
        onSheet: (sheet) => {
          if (!events.some(isAquarellePhotoEvent)) aquarelleAdoptSheetRef.current?.(target.appFrame, sheet);
        },
        size: { width: canvasWidth, height: canvasHeight },
        // quick 261228-jgk: the reveal photo source — the document photo
        // reference at the applied frame feeds the photoPrint photo base (the
        // per-render ports object re-reads the launch context each call).
        photoBaseReference: (frame) => {
          const layerId = launchContext?.layerId;
          return layerId ? resolvePhotoReferencePlacementAt(layerId, target.appFrame + frame, projectCanvasWidth) : null;
        },
        paper: {
          paperId: bgMeta.background,
          grainStrength: bgMeta.grainStrength,
          grainScale: bgMeta.grainScale ?? 1,
          paperEmboss: bgMeta.paperEmboss ?? 0.3,
        },
        // 64-07 (MED-17): the bake renders with the ACTIVE layer document's
        // current light — resolved at render time, never a copied prop.
        light: documentLight(),
        // 64-21 (MED-02): same rule for the sheet seed — the recorded field or
        // the layer-id derivation, so the Apply bake replays on its own grain.
        paperSeed: documentPaperSeed(),
        // 261222-fhh UAT: when the live sheet is displayed over the aligned DOM
        // fond, the bake exports the same compensated transmittance the live
        // sheet displays and captures — committed keys keep the Law 1 gate.
        paperFondAligned: getAquarellePaperFondAligned(),
        // quick 261213-tpo (L6): the bake renders with the document's Solid
        // Bristle tuning (applied once on the bake engine before its first
        // stroke), so Apply reproduces the live surface exactly.
        solidTuning: documentSolidTuning(),
        publish: async (frame) => {
          // 261026 axis 2 (watercolor-loop-render-split): the baked sheet is the
          // SCRIPT layer only. On a group frame the rail's cached paint is the
          // durable pixel-only base — the group SOURCE key payload at this phase
          // offset — and publishing the raw bake would erase it (the pre-revert
          // destruction). Composite with the same multiply law the live capture
          // uses, then publish the COMPOSITE under the lifecycle target. Fail
          // closed when the base cannot be resolved: a stroke-only sheet must
          // never reach a group base.
          //
          // 261031-qps (Quick B): the base decision belongs to the ONE durable-
          // base authority, resolved by `prepareRotoScriptTarget`; this closure
          // only DISPATCHES on that result. `durableBaseBytes` null = KNOWN
          // empty → the raw bake is the key's complete content; bytes = the
          // proven pre-script cache → multiply-composite; absent = the
          // authority refused (unprovable base) → fail closed, never a
          // stroke-only replace. `durableBaseKind: 'reveal'` = a reveal-owned
          // key whose picture is wash × placed reference, never a pixel base.
          let publishBytes = frame.bytes;
          let durableBaseSource: 'authority-base' | 'known-empty' | 'reveal' | 'unknown' = 'unknown';
          if (target.durableBaseKind === 'reveal') {
            // 261031-qps (Quick B): a reveal-owned key's picture is wash ×
            // placed reference. Render the applied timeline through the photo
            // with the OWNING reveal clip's stored knobs instead of publishing
            // the raw wash. The render-only port fails closed on a missing
            // reference or an empty wash timeline — zero writes either way.
            const revealClip = revealClipForKey(target.sourceKeyId ?? target.keyId);
            const rendered = revealClip === null
              ? { ok: false as const, error: 'reveal-rail-not-found' }
              : await renderRevealTail({
                  events,
                  canonicalStart: frame.appFrame,
                  frameCount: 1,
                  motion: revealClip.motion ?? { deformation: 0, position: 0 },
                  mode: revealClip.mode,
                  colorize: revealClip.colorize === true,
                  colorizeMix: revealClip.colorizeMix ?? 100,
                  photoWiggle: revealClip.photoWiggle === true,
                  paintSeedVariation: revealClip.paintSeedVariation === true,
                  signal: new AbortController().signal,
                });
            const revealFrame = rendered.ok ? rendered.frames[0] : undefined;
            const revealReason = rendered.ok ? 'reveal-frame-missing' : rendered.error;
            // IN-01: identity-check the rendered frame exactly like the stack
            // slow path — a clamped or off-by-one span must never publish
            // another frame's bytes onto this key.
            if (!rendered.ok || !revealFrame || revealFrame.appFrame !== frame.appFrame) {
              recordAquarelleRenderSplitEvent('script-bake-result', {
                appFrame: frame.appFrame,
                targetKeyId: frame.keyId,
                ok: false,
                reason: revealReason,
              });
              onFailure?.({ stage: 'publish', reason: revealReason });
              return false;
            }
            durableBaseSource = 'reveal';
            publishBytes = revealFrame.bytes;
          } else if (target.durableBaseBytes === null) {
            // KNOWN empty base (blank promotion): the script IS the key's
            // complete content, so the raw bake is complete — no composite.
            durableBaseSource = 'known-empty';
          } else if (target.durableBaseBytes !== undefined) {
            durableBaseSource = 'authority-base';
            const composed = await composeRotoScriptRebakeFrame({
              durableBaseBytes: target.durableBaseBytes,
              sheetBytes: frame.bytes,
              appFrame: frame.appFrame,
              size: { width: frame.width, height: frame.height },
            });
            recordAquarelleRenderSplitEvent('script-bake-composite', {
              appFrame: frame.appFrame,
              targetKeyId: target.keyId,
              targetSourceKeyId: target.sourceKeyId ?? null,
              durableBase: durableBaseSource,
              baseResolved: true,
              composed: composed !== null,
              size: { width: frame.width, height: frame.height },
            }, { baseInk: target.durableBaseBytes, sheetInk: frame.bytes, composedInk: composed?.bytes ?? null });
            recordAquarelleAlphaProof('composite-alpha-proof', {
              appFrame: frame.appFrame,
              targetKeyId: target.keyId,
              durableBase: durableBaseSource,
              composed: composed !== null,
            }, { base: target.durableBaseBytes, sheet: frame.bytes, composed: composed?.bytes ?? null },
              [{ label: 'base->composed', base: target.durableBaseBytes, other: composed?.bytes ?? null }],
              { dumpPng: true });
            if (!composed) {
              recordAquarelleRenderSplitEvent('script-bake-result', {
                appFrame: frame.appFrame,
                targetKeyId: frame.keyId,
                ok: false,
                reason: 'durable-base-unavailable',
              });
              onFailure?.({ stage: 'publish', reason: 'durable-base-unavailable' });
              return false;
            }
            publishBytes = composed.bytes;
          } else {
            // The authority could not prove a base: the key may carry cached
            // paint and a replace would erase it.
            recordAquarelleRenderSplitEvent('script-bake-result', {
              appFrame: frame.appFrame,
              targetKeyId: frame.keyId,
              ok: false,
              reason: 'durable-base-unknown',
            });
            onFailure?.({ stage: 'publish', reason: 'durable-base-unknown' });
            return false;
          }
          captureAquarelleRenderSplitDisplay('script-bake-before-publish', frame.appFrame, {
            bakeTargetKeyId: frame.keyId,
            bakeEvents: events.length,
            durableBase: durableBaseSource,
          });
          recordAquarelleRenderSplitEvent('script-bake', {
            appFrame: frame.appFrame,
            targetKeyId: frame.keyId,
            target: { keyId: target.keyId, appFrame: target.appFrame },
            durableBase: durableBaseSource,
            events: events.length,
            diagnostics: bakeDiagnostics,
            width: frame.width ?? null,
            height: frame.height ?? null,
            currentFrame: launchContextRef.current?.startFrame ?? null,
            bakeFrame: summarizeRenderedFrame({ appFrame: frame.appFrame, bytes: frame.bytes, width: frame.width, height: frame.height }),
            publishFrame: summarizeRenderedFrame({ appFrame: frame.appFrame, bytes: publishBytes, width: frame.width, height: frame.height }),
          }, { bakeInk: frame.bytes, publishInk: publishBytes });
          const ok = await rotoPersistence.upsertCachedFrame(
            { frameIndex: 0, appFrame: frame.appFrame, bytes: publishBytes, width: frame.width, height: frame.height },
            false,
            undefined,
            undefined,
            launchContext?.layerId,
            undefined,
            launchContext?.operationId,
            bgMeta,
            frame.keyId,
          );
          recordAquarelleRenderSplitEvent('script-bake-result', {
            appFrame: frame.appFrame,
            targetKeyId: frame.keyId,
            ok,
          });
          captureAquarelleRenderSplitDisplay('script-bake-after-publish', frame.appFrame, { bakeOk: ok });
          // aquarelle-apply-invisible: a cache-only publish never reaches the
          // display — the live aquarelle sheet is empty and the cached preview
          // base still holds the pre-Apply bytes. Force the same content-token
          // reconcile the completion path uses.
          if (ok && launchContextRef.current?.startFrame === frame.appFrame) {
            const generation = Math.max(
              rotoPreviewBaseContentToken(),
              previewBasePort.getAppliedPreviewBaseContentToken() ?? 0,
            );
            loadCachedRotoReferenceFrame(
              frame.appFrame,
              previewBasePort,
              undefined,
              true,
              generation,
            );
            physicPaintVersion.value++;
          }
          // dup-hidden-marker-divergence (work item a): a cache write the
          // persistence layer refused is a publish failure with its own
          // precise reason — the capsule must say so, not just "could not paint".
          if (!ok) onFailure?.({ stage: 'publish', reason: 'publish-write-refused' });
          return ok;
        },
      });
    },
    // quick 261124-0l5: Apply = PASTE. The one paste implementation records
    // the copied script on the destination key before the bake; a refused
    // edit returns null and the controller fails the Apply outright (a
    // raster-only render would leave the key owning no Living Script).
    pasteAquarelleScript: (input) => recordAquarelleScriptPasteRef.current?.(input) ?? null,
    onFirstAcceptedBrush: () => acceptRotoScriptBrushRef.current(),
    setNavigationLocked: setRotoScriptNavigationLocked,
  });
  // 64-19 (CR-01 / MED-17): the relight run is created ONCE, so it reads the
  // Apply controller through a ref (the menuUndoRef / aquarelleRebakeRef
  // pattern) — never a stale first-render wrapper.
  const rotoScriptRef = useRef(rotoScript);
  rotoScriptRef.current = rotoScript;
  rotoScript.updateEngine(rotoMutationPort);
  rotoScript.updateSource({
    selectionKind: currentFrameSelectionKind,
    layerId: launchContext?.layerId ?? null,
    keyId: currentPhysicalCell.kind === 'real' ? currentPhysicalCell.keyId : null,
    appFrame: currentFrame,
  });
  const rotoScriptLibrary = useRotoScriptLibraryController({
    request: async () => { throw new Error('Bridge request adapter is installed by the library hook.'); },
    capturePersistence: rotoScript.captureScriptForPersistence,
    captureThumbnail: async (scriptAlphaCanvas, composite) => {
      const currentBridgeMode = bridgeMode === 'Unavailable' ? await detectPhysicsPaintBridgeMode() : bridgeMode;
      return createRotoScriptThumbnail({
        scriptAlphaCanvas,
        // 261026-nvq: 'multiply' for the opaque aquarelle transmittance sheet,
        // 'source-over' (default) for the engine-1 alpha canvas.
        scriptComposite: composite,
        sourceWidth: projectCanvasWidth,
        sourceHeight: projectCanvasHeight,
        background: buildRotoBackgroundMetadata(settings),
        ...(currentBridgeMode === 'Tauri' ? { nativeEncoder: createPhysicPaintThumbnailNativeEncoder() } : {}),
      });
    },
    replaceClipboard: rotoScript.replaceClipboardFromPersisted,
    // quick 261230-gft follow-up 3: settle-time callers (onSettledLaunchContext
    // → updateProjectContext) run synchronously after setLaunchContext but
    // before the re-render — read the ref, not the render-state closure.
    getLaunchContext: () => launchContextRef.current,
    // 260925-iy6 UAT round 6 ("no work, no log, fail in silent"): the status
    // capsule renders `applyStatus !== 'success' ? applyMessage : null`, so a
    // message written while a prior apply left `applyStatus === 'success'` was
    // stored and then filtered out. Every log must move applyStatus too, or a
    // failure looks like a dead control.
    log: (message, isError) => { setApplyMessage(message); setApplyStatus(isError ? 'error' : 'idle'); if (isError) setLastError(message); },
    // quick-260922-al1: the Studio supplies the OUTBOUND scope edge explicitly
    // (the adapter's default would serve just as well, but naming it here keeps
    // the one remaining port that leaves this realm visible at the wiring site).
    publishScriptScope: (scope) => { void requestPhysicPaintProjectContext(scope); },
    // quick 261230-gft follow-up 5: a referenced-action deletion settle replaces
    // the Studio realm's physical document (replaceRotoPhysicalDocument bumps
    // physicPaintVersion only — the efxPaintVersion-arm sync effect never
    // fires), so the main realm's mirror kept the pre-delete revision and the
    // next Play Script / Group Regenerate failed its staging gate. Push the
    // replaced document through the normal sync channel immediately.
    publishDocumentSync: async () => {
      documentSyncDirty.value = true;
      await flushDocumentSyncRef.current();
    },
  }, bridgeMode);
  // 52-04 (D-10): the reveal bake loads the library script snapshot by id — the
  // rail references the library script, never a copy. Wire the store's reveal
  // script loader to the SCRIPTS library's loadSnapshot so createRevealRail
  // (Plan 01) can resolve the script for the bake.
  useEffect(() => {
    _setEfxPaintRevealScriptLoader((scriptId) => rotoScriptLibrary.loadSnapshot(scriptId));
    return () => _setEfxPaintRevealScriptLoader(null);
  }, [rotoScriptLibrary]);
  const physicalMutationAvailable = useComputed(() => {
    physicPaintRotoPhysicalOperationLeaseVersion.value;
    // 47-01: re-resolve the lease for the currently active track — the active
    // track can change without any lease activity (row click / add / dup).
    efxPaintVersion.value;
    const projectContextId = launchContext?.project?.contextId;
    return !launchContext || (
      !!projectContextId
      && physicPaintStore.isRotoPhysicalOperationAvailable(
        projectContextId,
        launchContext.layerId,
        studioActiveTrackId(),
      )
    );
  });
  const mutationLocked = rotoScript.mutationLocked.value || !physicalMutationAvailable.value;
  const isPhysicalMutationLocked = useCallback(
    () => rotoScript.mutationLocked.peek() || !physicalMutationAvailable.peek(),
    [physicalMutationAvailable, rotoScript.mutationLocked],
  );
  // 261130-gto: ONE operation-in-flight latch over the shipped gates (script
  // apply, path-edit re-bake, undo/redo replay, script edit, capture
  // settlement). The four canvas actions gate on it; the action entry points
  // refuse programmatic re-entry through the same latch.
  const operationInFlight = useComputed(() => isStudioOperationInFlight({ applying: rotoScript.applying.value, capturesInFlight: aquarelleCapturesInFlightRef.current.size > 0 }));
  // 43.5-05 (D-18): entering a mutation-locked state disarms an armed Push
  // tool; the unmount cleanup guarantees the session-only armed state never
  // survives a Studio reopen (D-19). A push tool mid-commit is exempt (smoke
  // 3): its own mutation must not disarm it, so the tool stays armed for the
  // next chained push.
  // 261022-mne: a mutation lock never ends an armed Solo — frame navigation
  // rides the same lock (prepareNavigation begins a script operation), so the
  // lock effect keeps push-tool behavior only.
  useEffect(() => {
    if (mutationLocked && !isPushCommitInFlight()) disarmPushTool();
    return () => {
      if (!isPushCommitInFlight()) disarmPushTool();
    };
  }, [mutationLocked]);
  // 261022-mne: the session Solo arm survives the whole Studio session — frame
  // navigation, playback, selection changes and mutation locks never end it.
  // Only a re-click of the pill, the keyboard Escape layer, a launch
  // replacement, or this unmount do.
  useEffect(() => () => {
    disarmSolo();
  }, []);
  // quick-261023-l35: drop the bound snapshot identity and the dirty baseline
  // with the realm — a dead session must never be read as dirty.
  useEffect(() => () => {
    studioScriptSnapshot.reset();
  }, [studioScriptSnapshot]);
  // quick-261025-awl: a closed Studio cannot leave a stale ownership lock.
  useEffect(() => () => {
    clearFrameScriptOwner();
  }, []);
  // quick-261025-awl (D-01/D-02): the ONE explicit-selection ownership funnel.
  // Resolves the frame's single script owner from both session stores (plus an
  // optional live Brush ledger sample) and switches the active module only for
  // exactly one owner; both/none leave it untouched. Always republishes the
  // lock signal so the Studio top bar never shows a stale owner. Declared here
  // (before every seam) so later closures reference it without a TDZ hazard.
  const applyFrameModuleState = useCallback(
    (frame: number) => {
      // The KEY context every gate shares: the O(1) projection cell only.
      const scriptCell = resolveStudioScriptCell(frame);
      const owner = resolveFrameScriptOwner(frame, scriptCell);
      // 261027-klx: Water color is the only module, so there is no module
      // switch to publish — only the frame's single owner.
      setFrameScriptOwner(owner);
      // DEV-only provenance: an owner republish is the exact reported path
      // (navigate onto a phantom key). Auto-write the report on EVERY resolve
      // so a fresh diag lands without requiring a Select click. The RESOLVE
      // block records the raw facts behind the published owner. `frame` (the
      // resolve target) and `currentFrame` (the report's own frame) are
      // reported side by side: the two can differ during navigation.
      if (import.meta.env.DEV) {
        try {
          const launch = launchContextRef.current;
          const activeTrackId = studioActiveTrackId();
          const cellKeyId = scriptCell && scriptCell.kind === 'real' ? scriptCell.keyId : null;
          const liveKeyId = launch
            ? physicPaintStore.getRotoRealKeyRecordByAppFrame(launch.layerId, activeTrackId, frame)?.keyId ?? null
            : null;
          // quick-261026-odd (run-4 fix): the gates' OWN evaluation context,
          // so a stale graph can never again hold `true` unnoticed.
          const gate = gateDiagnosticsRef.current();
          captureMoveProvenanceNow('owner-resolve', {
            currentFrame: launch?.startFrame ?? null,
            resolve: {
              frame,
              cellKind: scriptCell?.kind ?? 'none',
              cellKeyId,
              liveKeyId,
              hasWatercolor: hasAquarelleScriptForFrame(frame),
              // Run-4 diagnostics: what the GATES themselves evaluated.
              gateCellFrame: gate.frame,
              gateCellKind: gate.cellKind,
              gateHasWatercolor: gate.hasWatercolor,
              aquarelleRevision: aquarelleStrokesRevision.peek(),
              publishedOwner: owner,
              lockedModule: lockedModuleForOwner(owner),
              watercolorMoveAvailable: watercolorMoveAvailable.peek(),
            },
          });
        } catch (error) {
          console.warn('[owner-resolve] report failed', error);
        }
      }
    },
    [resolveStudioScriptCell],
  );
  // Navigation already locks the engine input and navigation coordinator. Keep
  // the static Studio controls keyed only to real script mutations so the
  // navigation lock's true/false pulse cannot invalidate their memo props.
  const staticControlsLocked = mutationLocked && !rotoScriptNavigationLocked;
  const loopScriptRows = rotoScriptLibrary.rows.value;
  // quick-260922-al1 (code review CR-01): ownership of the refusal line the two
  // apply sites publish. `applyStatus` never reaches 'success' on this path, so
  // the capsule would keep showing a stale refusal after a later apply
  // succeeds — clearing is gated on this flag so only the publisher clears it.
  const scriptApplyRefusalOwnedRef = useRef(false);
  const clearOwnedScriptApplyRefusal = useCallback(() => {
    if (!scriptApplyRefusalOwnedRef.current) return;
    scriptApplyRefusalOwnedRef.current = false;
    setApplyMessage(null);
    setApplyStatus('idle');
  }, [setApplyMessage, setApplyStatus]);
  const handleScriptRowActivate = useCallback(async (id: string) => {
    const loaded = await rotoScriptLibrary.activateAndLoad(id);
    if (!loaded) return;
    const linkedGroups = getLinkedRotoGroupsForAction(rotoLoopClips, id);
    const selectedGroupId = selectedLoopClipId.peek();
    const preservedGroup = linkedGroups.find((group) => group.loopId === selectedGroupId) ?? null;
    const cursorFrame = launchContextRef.current?.startFrame ?? 0;
    activeLinkedLoopClipId.value = (
      preservedGroup ?? chooseCursorRelativeLinkedGroup(linkedGroups, cursorFrame)
    )?.loopId ?? null;
  }, [rotoLoopClips, rotoScriptLibrary]);
  const handleSelectedScriptLoadAndApply = useCallback(async () => {
    const selectedId = rotoScriptLibrary.selectedId.peek();
    if (!selectedId) return;
    const preparation = rotoScript.prepareScriptLoadAndApply();
    if (!preparation) return;
    try {
      const loaded = await rotoScriptLibrary.activateAndLoad(selectedId, preparation);
      if (!loaded) {
        // 55-06 (D-09/D-11): a refused library row must name what went wrong
        // on the EXISTING owned-refusal surface — no second error channel.
        // The host yields codes; this mapper names them. The library's raw
        // `Refused script: <code>` log is not the user-facing line.
        const row = rotoScriptLibrary.rows.value.find((candidate) => candidate.id === selectedId);
        const refusal = row && 'refusal' in row ? (row.refusal as string | undefined) : undefined;
        if (refusal) {
          const message = buildRotoScriptApplyRefusalMessage({ code: refusal });
          if (message) {
            setLastError(message);
            setApplyMessage(message);
            setApplyStatus('error');
            scriptApplyRefusalOwnedRef.current = true;
          }
        }
        return;
      }
      const applied = await rotoScript.applyPreparedScript(preparation);
      if (applied) {
        setLastError(null);
        clearOwnedScriptApplyRefusal();
      } else {
        // quick-260922-al1 (Task 3): a refused apply surfaces through the
        // EXISTING status capsule — the same route the rail-set rejections
        // already take (useRotoPhysicalEditCoordinator.ts:1909-1912), since the
        // `setLastError` value alone is discarded by its empty destructure. The
        // refusal copy wins where the code has one; every unaffected code keeps
        // the clipboard's own message.
        const error = rotoScript.error.peek();
        const message = buildRotoScriptApplyRefusalMessage(error) ?? error?.message ?? null;
        if (message) {
          setLastError(message);
          setApplyMessage(message);
          setApplyStatus('error');
          scriptApplyRefusalOwnedRef.current = true;
        }
      }
    } finally {
      rotoScript.cancelPreparedScriptLoadAndApply(preparation);
    }
  }, [rotoScript, rotoScriptLibrary, setLastError, setApplyMessage, setApplyStatus, clearOwnedScriptApplyRefusal]);
  // 260905-dso: the relocated buffer Apply/Clear handlers — identity-stable
  // useCallbacks wired into the workflow memo (the Tools popover Actions
  // section). Bodies moved verbatim from the rightPanel scripts props.
  const handleApplyScript = useCallback(() => {
    void (async () => {
      // 261123-pee (HOLD-WET) + quick 261124-0l5 (PASTE): Apply records the
      // copied Living Script onto the destination key under fresh ids, then
      // commits the WET one-frame look as the replay of those pasted strokes —
      // the bake skips its end settle and filters recorded Drys; an explicit
      // Dry later settles the key like it settles the live sheet.
      const success = await rotoScript.applyScript('wet', { paste: true });
      if (success) {
        setLastError(null);
        clearOwnedScriptApplyRefusal();
      } else {
        // quick-260922-al1 (Task 3): the same explicit refusal surface as
        // handleSelectedScriptLoadAndApply above — one route for both apply
        // entry points, and nothing else about Apply changes.
        const error = rotoScript.error.peek();
        const message = buildRotoScriptApplyRefusalMessage(error) ?? error?.message ?? null;
        if (message) {
          setLastError(message);
          setApplyMessage(message);
          setApplyStatus('error');
          scriptApplyRefusalOwnedRef.current = true;
        }
      }
    })();
  }, [rotoScript, setLastError, setApplyMessage, setApplyStatus, clearOwnedScriptApplyRefusal]);
  const handleDiscardScript = useCallback(() => {
    rotoScript.discardScript();
    setLastError(null);
  }, [rotoScript, setLastError]);
  // Quick 261019-mj2 (D-01): non-real cells no longer disable canvas input —
  // the pointerdown self-promotes a blank key while the stroke paints on the
  // warm canvas. The only remaining canvas lock is the physical mutation lease;
  // a live self-promotion is exempt from it so the fast second stroke flows.
  const rotoInputDisabled = mutationLocked && !autoKeyPromotionPaintExempt.value;
  // 261027-klx: only the paper-display actions survive engine-1. Their engine
  // seam is the app-owned preview base (background mode mirror); every tool
  // setter left with the Brush engine.
  const { setBackground, setGrainStrength, setGrainScale, setPaperEmboss } = usePhysicsPaintEngineActions({
    engine: previewBasePort,
    settings,
    setSettings,
    isMutationLocked: isPhysicalMutationLocked,
  });
  // 261027-klx: the live pigment is app state — the canvas mount forwards
  // settings.color to the aquarelle layer, which reads it at stroke time.
  // Compare-then-write so a same-color pick never wakes subscribers.
  // 2026-12-30: the FG swatch mirrors the active colour on every path (palette
  // pick, picker, Auto-color, brush-bag pigment) — setForeground is itself
  // compare-then-write.
  const handleActiveColorChanged = useCallback((color: string) => {
    setSettings((current) => (current.color === color ? current : { ...current, color }));
    paintStore.setForeground(color);
  }, [setSettings]);
  // quick 261218-qrc: the ONE manual-colour entry point — a manual pick turns
  // Auto-color OFF (persisted) so the chosen colour paints. Auto-color's own
  // sampling and the brush-defaults sink keep the raw setter.
  const handleManualColorChanged = useCallback((color: string) => {
    deactivateAquarelleAutoColorForManualPick();
    handleActiveColorChanged(color);
  }, [handleActiveColorChanged]);
  // quick 261124-tje: a brush bag that names a colour (the Pen's pigment) lands
  // through the SAME compare-then-write colour setter every swatch uses. The
  // effect returns the unregister, so a remount never leaves a stale handler
  // receiving colours (the lift-preview sink contract).
  useEffect(
    () => registerAquarelleBrushDefaultsColorSink(handleActiveColorChanged),
    [handleActiveColorChanged],
  );
  // quick 261124-tje: a fresh Studio opens on the default brush's BAG, not on
  // the acrylic medium record. The working height is real by now, so the px
  // conversion matches the visible Brush size control by construction. The ref
  // makes it one-shot across canvas resizes; the bag is a landing value set,
  // never persisted.
  useEffect(() => {
    if (brushDefaultsLandedRef.current || canvasHeight <= 0) return;
    brushDefaultsLandedRef.current = true;
    applyAquarelleBrushDefaults(aquarelleSelectedTipId.value);
  }, [canvasHeight]);
  // 261029: the Studio tool shortcuts. N / B / W / E / P pick a painting tool
  // and leave Move/Edit mode (N is the Watercolor tool);
  // A toggles the Move/Edit (Select) surface — leaving resumes the previous
  // paint tool, which the surface never replaced; Tab cycles the stroke-type
  // filter Paint → Eraser → All while Move/Edit is on.
  // Every read is `.peek()` — the Studio render body never subscribes a
  // selection signal.
  const handleSelectAquarelleTool = useCallback((tool: AquarelleTool) => {
    // 61-08 (D-06): a paint-tool press (rail or A/B/W/P/E) clears the vector pen
    // and ends path edit — the input surfaces are mutually exclusive.
    vectorPathSession.exitVectorPen();
    vectorPathSession.exitPathEdit();
    setAquarelleSelectMode(false);
    // quick 261121-mtu: the ONE tool-pick seam (same as the rail and the row).
    selectAquarellePaintTool(tool);
  }, []);
  // 261230-7c0 UAT round 1: bare R cycles the paint colour mode — normal
  // colour -> Auto-color -> photo reveal -> Photo spray (cycleAquarelleColorMode).
  const handleCycleColorMode = useCallback(() => {
    cycleAquarelleColorMode();
  }, []);
  // Quick 261217-lze: the shared pick plumbing — the live engine export, the
  // store's beneath composite and the photo sampler — extracted so the 1×1
  // picker and the Auto-color grid sampler read the same source stack.
  const buildAquarellePickSource = useCallback(() => {
    let paintCanvas: HTMLCanvasElement | null = null;
    try {
      paintCanvas = aquarelleEnginePortRef.current?.exportCanvas('transparent', false) ?? null;
    } catch {
      paintCanvas = null;
    }
    // 261030-cnq UAT fix: with a Background photo active, sampling the DOM
    // monitor slice missed the photo and the pick fell through to the paint.
    // The store's flattened composite is the exact image the monitor draws —
    // every track except this one, plus the paper fond and the Background
    // photo — so it is the authoritative image UNDER this track's sheet.
    let beneathCanvas: HTMLCanvasElement | null = null;
    // 261030-cnq UAT round 3: a photo layer under the pointer is picked from
    // its SOURCE image — the photo's full color, never its display opacity and
    // never a blend with the paint.
    let photoSampler: ((u: number, v: number) => string | null) | null = null;
    // Quick 261217-lze UAT: the Auto-color Photo source also reads a hidden
    // Photo Reference — the ghost is a placement aid, the placed source is
    // still the document's photo (a stamped key has no other photo source).
    // 67-UAT-2: a PAINTED photo placement is canvas content — its colour is
    // the baked decal (grade + the decal fold: light, AO, saturation, glint,
    // blend, opacity), so the Photo source samples the visible composite for
    // it (the 1×1 picker's own law), never the pre-bake source. Only with no
    // painted placement as the colour reference (the explicit "Document
    // photo" row) does the Photo source read the document source at full
    // strength.
    let photoSourceSampler: ((u: number, v: number) => string | null) | null = null;
    // quick 261227-ikj UAT round 2 (the 67-UAT-2 amendment on the pick path
    // only): the bake stores the photo in the sheet's transmittance (white =
    // no pigment), so a painted placement's whites are alpha 0 and the pick
    // fell through to the paper fond. `placementSampler` reads the placement's
    // graded SOURCE pixel — the picker and the Auto-color canvas source use it
    // where the sheet has no pigment (paint on top still wins); the Photo
    // source uses the colour-reference placement's sampler where the placement
    // has a pixel.
    let placementSampler: ((u: number, v: number) => string | null) | null = null;
    try {
      const layerId = launchContextRef.current?.layerId ?? '';
      if (layerId !== '') {
        const activeTrackId = readDocumentActiveTrackId(layerId) || null;
        const record = physicPaintStore.getFlattenedFrameExcluding(
          layerId,
          currentFrame,
          activeTrackId ? new Set([activeTrackId]) : new Set<string>(),
          true,
          null,
          isSoloArmed() ? activeTrackId : null,
        );
        // A `transmittance` raster is the OPAQUE paint sheet meant for
        // multiply — reading it source-over would sample white. Fall back to
        // the DOM slices for that (transparent-document) case.
        beneathCanvas = record && !record.transmittance ? record.raster ?? null : null;
        photoSampler = createPhotoPickSampler(layerId, currentFrame, projectCanvasWidth, projectCanvasHeight);
        placementSampler = createPlacementPickSampler(
          getAquarellePhotoEventsForFrame(currentFrame),
          projectCanvasWidth,
          projectCanvasHeight,
        );
        const referenceEvent = getColourReferencePhotoEvent(currentFrame);
        photoSourceSampler = referenceEvent === null
          ? createPhotoPickSampler(
              layerId,
              currentFrame,
              projectCanvasWidth,
              projectCanvasHeight,
              {
                includeHiddenReference: true,
              },
            )
          : createPlacementPickSampler(
              [referenceEvent],
              projectCanvasWidth,
              projectCanvasHeight,
            );
      }
    } catch {
      beneathCanvas = null;
      photoSampler = null;
      photoSourceSampler = null;
      placementSampler = null;
    }
    return { paintCanvas, beneathCanvas, photoSampler, photoSourceSampler, placementSampler };
    // The launch context lands after the first render: without the project
    // size in the deps this closure kept the 1000×650 defaults, so the photo
    // sampler mapped the source with the wrong project size (picks shifted
    // off the photo — 2026-12-18 UAT).
  }, [currentFrame, projectCanvasWidth, projectCanvasHeight]);
  // Quick 261227-ikj: continuous Auto-color — the pick source frozen at the
  // press for the whole stroke (one press snapshot) and the re-sample anchor.
  const autoColorFrozenRef = useRef<ReturnType<typeof buildAquarellePickSource> | null>(null);
  const autoColorAnchorRef = useRef<{ x: number; y: number } | null>(null);
  // Quick 261227-ikj UAT round 1: the palette/state colour of the last
  // re-sample is applied ONCE at stroke end — a state write per re-sample
  // re-renders the Studio mid-stroke (SPEC risk 6, palette colour thrash).
  // quick 270101-fsi: the live per-sample pigment rides the queued sample
  // through the onSamplePigment seam (setAquarelleLiveSampleColor, a WeakMap
  // keyed by the event) and the recorded dense colorStops carry the same
  // series for replay; the engine base pigment is still set synchronously at
  // the press (the press live-pigment push).
  const autoColorPendingColorRef = useRef<string | null>(null);
  // Quick 261227-ikj UAT round 2: the colour merge between re-samples — the
  // blend { from, to } (the previous colour lerped to the newly sampled target
  // across the gap until the next re-sample) and the colour in effect (the
  // last per-sample colour pushed).
  const autoColorBlendRef = useRef<{ from: string; to: string } | null>(null);
  const autoColorCurrentRef = useRef<string | null>(null);
  // 261030-cnq: the ONE pick seam — sample the visible stack and write BOTH
  // color surfaces with the same normalized hex (the right-panel color law).
  // Returns true whenever the picker owns the press: an empty sample must
  // still never paint (the capture-phase consumption in the view).
  const handleAquarelleColorPick = useCallback((event: PointerEvent, stack: HTMLElement): boolean => {
    // The picker is inert while Move/Edit is armed — Select owns Alt (the
    // Alt+click stroke-delete law).
    if (!isAquarellePickerArmed() && !event.altKey) return false;
    if (event.button !== 0) return false;
    if (aquarelleSelectMode.peek()) return false;
    if (isPlaying) return false;
    const { paintCanvas, beneathCanvas, photoSampler, placementSampler } = buildAquarellePickSource();
    const hex = sampleAquarelleStackColor({
      stack,
      clientX: event.clientX,
      clientY: event.clientY,
      paintCanvas,
      beneathCanvas,
      photoSampler,
      placementSampler,
    });
    if (hex !== null) {
      handleManualColorChanged(hex);
      paintStore.setForeground(hex);
    }
    return true;
  }, [buildAquarellePickSource, handleManualColorChanged, isPlaying]);
  // Quick 261217-lze: Auto-color — sample the visible composite over a 2/4/16
  // CSS-px grid at the press and paint the whole stroke in it. Never consumes
  // the press (returns void); OFF is the first statement so the default path is
  // byte-identical to today (no DOM read, no exportCanvas, no color write).
  const handleAquarelleAutoColorSample = useCallback((event: PointerEvent, stack: HTMLElement): void => {
    if (!aquarelleAutoColorEnabled.peek()) return;
    // quick 261227-qi8: photo reveal is exclusive with Auto-color — the seam is inert while reveal is ON.
    if (aquarellePhotoRevealEnabled.peek()) return;
    if (event.button !== 0) return;
    if (aquarelleSelectMode.peek()) return;
    if (isPlaying) return;
    if (aquarelleActiveTool.peek() === 'lift' || (event.pointerType === 'pen' && (event.buttons & 32) === 32)) return;
    if (vectorPathSession.vectorPenActive.peek() || vectorPathSession.pathEditMutationId.peek() !== null) return;
    const pick = buildAquarellePickSource();
    const { paintCanvas, beneathCanvas, photoSourceSampler, placementSampler } = pick;
    // quick 261227-ikj: freeze the press pick source for the whole stroke so a
    // continuous re-sample reads the same snapshot; a re-sample-0 (or OFF)
    // press leaves both refs null (neutral path stays byte-identical).
    const resamplePx = aquarelleAutoColorResamplePx.peek();
    autoColorFrozenRef.current = resamplePx > 0 ? pick : null;
    autoColorAnchorRef.current = resamplePx > 0 ? { x: event.clientX, y: event.clientY } : null;
    // A fresh press starts a fresh stroke: no stale deferred colour survives.
    autoColorPendingColorRef.current = null;
    // quick 261230-rcz: the effective source mirrors the Photo spray availability — a painted placement OR a frame-resolved Photo Reference; without one the requested Photo source downgrades to Canvas.
    const requestedSource = aquarelleAutoColorSource.peek();
    const effectiveSource = effectiveAutoColorSource(
      requestedSource,
      autoColorPhotoSourceAvailable(currentFrame, launchContextRef.current?.layerId, projectCanvasWidth),
    );
    const hex = sampleAquarelleStackColorGrid({
      stack,
      clientX: event.clientX,
      clientY: event.clientY,
      gridPx: aquarelleAutoColorGridPx.peek(),
      source: effectiveSource,
      paintCanvas,
      beneathCanvas,
      photoSampler: photoSourceSampler,
      placementSampler,
    });
    if (hex !== null) {
      handleActiveColorChanged(hex);
      paintStore.setForeground(hex);
      pushAquarelleLivePigment(hex);
      // quick 270101-fsi: the press sample carries its own pigment — live
      // sample 0's pigFrom/pigTo equals the replay feed[0] (the base).
      setAquarelleLiveSampleColor(event, hex);
    }
    // UAT round 2: a fresh stroke starts at the press colour — no blend, and
    // the colour in effect is the sampled press colour (null on an empty
    // sample: the first re-sample adopts its colour outright).
    autoColorBlendRef.current = null;
    autoColorCurrentRef.current = hex;
  }, [buildAquarellePickSource, handleActiveColorChanged, isPlaying]);
  // Quick 261227-ikj: continuous Auto-color — while a stroke is in flight,
  // re-sample the frozen pick source every N CSS px of pointer travel and
  // give each pointer sample its colour (the engine's 261111-wd6 ramp then
  // blends consecutive samples). Runs at the capture phase before the
  // engine's own pointermove and never consumes the move (the engine still
  // sees every move). UAT round 2: the seam reads the COALESCED pointer
  // events (the engine's own idiom) — the browser coalesces pointermoves, so
  // the dispatched event alone ran at most once per frame while the engine
  // consumed every coalesced sample. quick 270101-fsi: a dense colorStops
  // entry per processed sample is recorded beside the per-sample pigment so
  // replay replays the identical series.
  const handleAquarelleAutoColorMoveSample = useCallback((event: PointerEvent, stack: HTMLElement): void => {
    if (aquarelleAutoColorEnabled.peek() !== true) return;
    // quick 261227-qi8: photo reveal is exclusive with Auto-color — the seam is inert while reveal is ON.
    if (aquarellePhotoRevealEnabled.peek()) return;
    const resamplePx = aquarelleAutoColorResamplePx.peek();
    if (resamplePx <= 0) return;
    const frozen = autoColorFrozenRef.current;
    if (frozen === null || autoColorAnchorRef.current === null) return;
    if ((event.buttons & 1) !== 1) return;
    if (aquarelleSelectMode.peek()) return;
    if (isPlaying) return;
    if (aquarelleActiveTool.peek() === 'lift' || (event.pointerType === 'pen' && (event.buttons & 32) === 32)) return;
    if (vectorPathSession.vectorPenActive.peek() || vectorPathSession.pathEditMutationId.peek() !== null) return;
    // quick 261230-rcz: the effective source mirrors the Photo spray availability — a painted placement OR a frame-resolved Photo Reference; without one the requested Photo source downgrades to Canvas.
    const requestedSource = aquarelleAutoColorSource.peek();
    const effectiveSource = effectiveAutoColorSource(
      requestedSource,
      autoColorPhotoSourceAvailable(currentFrame, launchContextRef.current?.layerId, projectCanvasWidth),
    );
    const gridPx = aquarelleAutoColorGridPx.peek();
    const coalesced = event.getCoalescedEvents?.() ?? [];
    const batch = coalesced.length > 0 ? coalesced : [event];
    for (let k = 0; k < batch.length; k += 1) {
      const sample = batch[k]!;
      const point = { x: sample.clientX, y: sample.clientY };
      let anchor = autoColorAnchorRef.current;
      if (anchor === null) break;
      if (autoColorResampleDue(anchor, point, resamplePx)) {
        // Re-anchor BEFORE sampling: a null sample keeps the current colour
        // and still re-anchors. The stop index is the drained sample count
        // plus this coalesced sample's index in the batch (`k`).
        autoColorAnchorRef.current = point;
        anchor = point;
        const hex = sampleAquarelleStackColorGrid({
          stack,
          clientX: point.x,
          clientY: point.y,
          gridPx,
          source: effectiveSource,
          paintCanvas: frozen.paintCanvas,
          beneathCanvas: frozen.beneathCanvas,
          photoSampler: frozen.photoSourceSampler,
          placementSampler: frozen.placementSampler,
        });
        const current = autoColorCurrentRef.current;
        if (hex !== null && (current === null || hex.toLowerCase() !== current.toLowerCase())) {
          if (current === null) {
            // No colour in effect to blend from — adopt the sample outright.
            autoColorBlendRef.current = null;
            autoColorCurrentRef.current = hex;
            autoColorPendingColorRef.current = hex;
            setAquarelleLiveSampleColor(sample, hex);
            pushAquarelleColorStop(hex, k);
            continue;
          }
          // UAT round 2 — the colour merge: the sampled colour is the blend
          // TARGET; the following samples lerp the previous colour to it over
          // the gap until the next re-sample (the blend length). A hex equal
          // to the colour in effect skips the blend.
          autoColorBlendRef.current = { from: current, to: hex };
        } else {
          autoColorBlendRef.current = null;
        }
      }
      const blend = autoColorBlendRef.current;
      const colour = blend === null
        ? autoColorCurrentRef.current
        : lerpAutoColorHex(
            blend.from,
            blend.to,
            Math.hypot(point.x - anchor.x, point.y - anchor.y) / resamplePx,
          );
      if (colour === null) continue;
      // Quick 12 (270101-fsi) dense-stop law: one colour per pointer sample —
      // the sample carries its own pigment (the layer's onSamplePigment seam)
      // AND a colorStops entry is recorded for EVERY processed sample
      // (ascending i); the stop IS the committed per-sample colour (the
      // spec's arc-length gradient law interpolates a sparse record along the
      // path). The guard only tracks the colour in effect and the deferred
      // stroke-end colour (the palette/state write stays deferred to stroke
      // end — SPEC risk 6, palette colour thrash).
      setAquarelleLiveSampleColor(sample, colour);
      pushAquarelleColorStop(colour, k);
      if (colour.toLowerCase() !== autoColorCurrentRef.current?.toLowerCase()) {
        autoColorCurrentRef.current = colour;
        autoColorPendingColorRef.current = colour;
      }
    }
  }, [isPlaying, currentFrame]);
  const handleAquarelleAutoColorStrokeEnd = useCallback(() => {
    autoColorFrozenRef.current = null;
    autoColorAnchorRef.current = null;
    autoColorBlendRef.current = null;
    autoColorCurrentRef.current = null;
    // quick 261227-ikj UAT round 1: the last re-sampled colour lands on the
    // palette/state once, at stroke end (the lze decision: it stays on the
    // brush after release).
    const pending = autoColorPendingColorRef.current;
    autoColorPendingColorRef.current = null;
    if (pending !== null) {
      handleActiveColorChanged(pending);
      paintStore.setForeground(pending);
    }
  }, [handleActiveColorChanged]);
  // 261030-cnq: the `I` shortcut and the rail Picker button drive the SAME
  // latch; both leave Move/Edit first (Select owns Alt).
  const handleToggleAquarellePicker = useCallback(() => {
    setAquarelleSelectMode(false);
    // 261107 UAT: sampling the canvas leaves animate mode — the rail-motion
    // boundary would otherwise swallow the pick.
    exitRailMotionEditing();
    toggleAquarellePickerLatched();
  }, []);
  // 261229-fu7 / 261229-m9x / 261230-jsj / quick 261230-llr / quick 261230-suy:
  // Photo spray and Dab brush — install the per-tip colour source at the press
  // (the engine calls it once per emitted tip). The dab branch is gated by the
  // independent session-only toggle in normal/auto/photo mode (reveal+dab
  // scatters the reveal print) and the response predicate (the toggle is not
  // a colour mode); it carries the stroke base colour inline: the seam pushes
  // `() => null` so the layer wrapper falls back to the stroke base hex
  // (record option (a), zero codec change). Peek reads only: outside those
  // gates, on a photo-less key (spray), or under Lift the seam pushes null and
  // does zero DOM work, so the default path stays byte-identical (no silent
  // single-colour tips — the bag and the record drop with it). Non-consuming —
  // never preventDefault / stopPropagation / setPointerCapture.
  const handleAquarellePhotoTipsPress = useCallback((_event: PointerEvent, _stack: HTMLElement): void => {
    const mode = aquarelleColorMode();
    if (aquarelleDabBrushEnabled.peek() && (mode === 'normal' || mode === 'auto' || mode === 'photo') && aquarelleActiveTool.peek() !== 'lift' && isDabBrushResponseId(aquarelleBrushForActiveTool().brushId, aquarelleActiveTool.peek())) {
      pushAquarellePhotoTipSource(() => null);
      return;
    }
    if (
      mode !== 'spray' ||
      !aquarellePhotoTipsAvailable.peek() ||
      aquarelleActiveTool.peek() === 'lift'
    ) {
      pushAquarellePhotoTipSource(null);
      return;
    }
    const { photoSourceSampler } = buildAquarellePickSource();
    pushAquarellePhotoTipSource(photoSourceSampler ?? (() => null));
  }, [buildAquarellePickSource]);
  const handleToggleAquarelleSelect = useCallback(() => {
    if (aquarelleSelectMode.peek()) {
      setAquarelleSelectMode(false);
      return;
    }
    // A scriptless key has nothing to select — the rail gate stays authoritative.
    if (!watercolorMoveAvailable.peek()) return;
    setAquarelleSelectMode(true);
  }, []);
  const handleCycleAquarelleSelectFilter = useCallback(() => {
    // Tab belongs to focus navigation outside the Move/Edit surface.
    if (!aquarelleSelectMode.peek()) return false;
    cycleAquarelleStrokeTypeFilter();
    return true;
  }, []);
  // Shift+A: enter Move/Edit when needed, then select every stroke the live
  // filter lists — or clear the selection when that whole list already is.
  const handleToggleSelectAllAquarelleStrokes = useCallback(() => {
    // 61-26 (WR-01): the shortcut re-checks the authoritative Select entry
    // before ANY write. A selection written behind a refused entry would have
    // no outline, no hit-test and no rail surface, and would surface the next
    // time Select is entered.
    if (!aquarelleSelectMode.peek()) {
      if (!watercolorMoveAvailable.peek()) return;
      setAquarelleSelectMode(true);
      // The entry choke point stays authoritative: it can still refuse (a
      // scriptless key). The write below must never depend on the attempt
      // having succeeded.
      if (!aquarelleSelectMode.peek()) return;
    }
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    const ids = listAquarelleStrokeSelectionIds(playFrame);
    const selected = scriptSelectedStrokeIds.peek();
    const allSelected = ids.length > 0 && ids.every((id) => selected.has(id));
    setAquarelleStrokeSelection(allSelected ? [] : ids);
  }, []);
  // The Water color half of the same law: Select cannot stay armed on a key
  // with no script. Painting the first stroke creates the script and re-arms;
  // navigating to a scriptless key disarms. Same effect() precedent — no
  // signal writes in the render body.
  useEffect(() => {
    const dispose = effect(() => {
      if (activeModule.value !== 'watercolor' || !aquarelleSelectMode.peek()) return;
      if (watercolorMoveAvailable.value || mutationLocked) return;
      setAquarelleSelectMode(false);
    });
    return dispose;
  }, [watercolorMoveAvailable, mutationLocked]);
  // 49-04 UAT fix: the swatch click must ALSO write the document fallback so
  // the monitor fond layer resolves the paper/solid/transparent record. The
  // 49-03 S6 write-through helper (backgroundModeToFallback) existed but the
  // click path never invoked it — the document fallback stayed transparent and
  // the monitor showed black. 'photo' is reserved for Phase 50 and has no
  // fallback record, so it is excluded from the write-through.
  const handleBackgroundChange = (mode: StudioBackgroundMode) => {
    setBackground(mode);
    const layerId = launchContext?.layerId;
    if (layerId && mode !== 'photo') {
      setBackgroundFallback(layerId, backgroundModeToFallback(mode, settings));
    }
  };
  // 260923-bcm: one synchronous action — settings + track mirror + document
  // fallback — so the scale reaches playback/fond the same render and survives
  // reopen (settings hydrate only from document.background.fallback). No engine
  // call: visible background is suppressed at PhysicsPaintCanvasMount.
  // 261017-vcn I-04 remainder: the surviving grain pair also writes the
  // paper-display record (setPaper*) so the paper-display record and the
  // document fallback / track metadata stay in sync in the same turn. The
  // paper-only pair is gone — one pair only (Q6).
  // PAPER-03 (2026-11-02): one paper display edit can write the fond twice in
  // one turn — the paper setter and the settings write-through. Record ONE
  // unified-ledger entry spanning both writes so Undo returns to the pre-edit
  // document, never to an intermediate one.
  const recordPaperDisplayEdit = (
    paperEdit: BackgroundEditDescriptor | null,
    fallbackEdit: BackgroundEditDescriptor | null,
  ) => {
    if (!paperEdit && !fallbackEdit) return;
    const first = paperEdit ?? fallbackEdit!;
    const last = fallbackEdit ?? paperEdit!;
    rotoMoveHistory.recordBackgroundEdit(
      first === last ? first : { ...first, operationId: crypto.randomUUID(), after: last.after },
    );
  };
  const handleGrainScaleChange = (scale: number) => {
    const layerId = launchContext?.layerId;
    const nextSettings = { ...settings, grainScale: scale };
    setGrainScale(scale);
    let paperEdit: BackgroundEditDescriptor | null = null;
    if (layerId) {
      paperEdit = physicPaintStore.setPaperScale(layerId, scale);
      physicPaintStore.setRotoBackgroundMetadata(layerId, studioActiveTrackId(), buildRotoBackgroundMetadata(nextSettings));
    }
    let fallbackEdit: BackgroundEditDescriptor | null = null;
    if (layerId && settings.background !== 'photo') {
      const result = setBackgroundFallback(layerId, backgroundModeToFallback(settings.background, nextSettings));
      fallbackEdit = result.ok ? result.descriptor : null;
    }
    recordPaperDisplayEdit(paperEdit, fallbackEdit);
  };
  // 260925-iy6 UAT follow-up: same synchronous write-through as the scale —
  // the strength must clear both flattened memos and bump the version clock in
  // the same turn, not wait for the deferred useRotoBackgroundMetadataSync.
  const handleGrainStrengthChange = (strength: number) => {
    const layerId = launchContext?.layerId;
    const nextSettings = { ...settings, grainStrength: strength };
    setGrainStrength(strength);
    let paperEdit: BackgroundEditDescriptor | null = null;
    if (layerId) {
      paperEdit = physicPaintStore.setPaperStrength(layerId, strength);
      physicPaintStore.setRotoBackgroundMetadata(layerId, studioActiveTrackId(), buildRotoBackgroundMetadata(nextSettings));
    }
    let fallbackEdit: BackgroundEditDescriptor | null = null;
    if (layerId && settings.background !== 'photo') {
      const result = setBackgroundFallback(layerId, backgroundModeToFallback(settings.background, nextSettings));
      fallbackEdit = result.ok ? result.descriptor : null;
    }
    recordPaperDisplayEdit(paperEdit, fallbackEdit);
  };
  // quick 261222-tgt: the per-document "Paper emboss" setting (0..5, default 1)
  // mirrors handleGrainScaleChange — settings + track mirror + document
  // fallback in one synchronous action so the paper emboss reaches the bake /
  // live render the same turn and survives reopen. No engine call here: the
  // canvas layer binds it via getAquarellePaperEmboss.
  const handlePaperEmbossChange = (paperEmboss: number) => {
    const layerId = launchContext?.layerId;
    const nextSettings = { ...settings, paperEmboss };
    setPaperEmboss(paperEmboss);
    let paperEdit: BackgroundEditDescriptor | null = null;
    if (layerId) {
      paperEdit = physicPaintStore.setPaperEmboss(layerId, paperEmboss);
      physicPaintStore.setRotoBackgroundMetadata(layerId, studioActiveTrackId(), buildRotoBackgroundMetadata(nextSettings));
    }
    let fallbackEdit: BackgroundEditDescriptor | null = null;
    if (layerId && settings.background !== 'photo') {
      const result = setBackgroundFallback(layerId, backgroundModeToFallback(settings.background, nextSettings));
      fallbackEdit = result.ok ? result.descriptor : null;
    }
    recordPaperDisplayEdit(paperEdit, fallbackEdit);
  };
  // 64-07 (MED-17) / 64-18 (CR-02): the ONE light writer. The store owns the
  // mutation, the engine band clamp and the descriptor; both handlers below
  // share this single call site. A same-value patch returns a null descriptor
  // and writes nothing, so no ledger entry and no signature change.
  const writeDocumentLight = (patch: Partial<PaintDocumentLight>): BackgroundEditDescriptor | null => {
    const layerId = launchContext?.layerId;
    if (!layerId) return null;
    const result = setDocumentLight(layerId, patch);
    return result.ok ? result.descriptor : null;
  };
  // 64-18 (CR-02): the gesture's FIRST descriptor, parked for the release
  // boundary — a descriptor ref, never a light mirror (the document IS the
  // light state). No signal, no render-body write.
  const documentLightGestureRef = useRef<BackgroundEditDescriptor | null>(null);
  // quick 261213-tpo (L6): the tuning bag's gesture twin — the FIRST descriptor
  // of a Solid Tuning drag, parked for the release boundary (never a tuning
  // mirror; the document is the tuning state).
  const documentSolidTuningGestureRef = useRef<BackgroundEditDescriptor | null>(null);
  // 64-19 (CR-01 / MED-17): one bounded re-bake per light change, through the
  // shipped Apply seam that resolves the document light at bake time. Created
  // ONCE over refs — every guard reads live state at call time, so no effect
  // ever churns. The last-seen light is a canonical SIGNATURE string, never a
  // light mirror: the document remains the only light state.
  const lastSyncedLightSignatureRef = useRef<string | null>(null);
  // quick 261213-tpo (L6): the tuning's canonical signature, on the light
  // ref's exact terms — a signature string, never a tuning-bag mirror (the
  // document remains the only tuning state; the live signal is its engine
  // projection).
  const lastSyncedTuningSignatureRef = useRef<string | null>(null);
  // pressure-size-rerender (2026-12-21): the RENDER tuning signature baseline
  // — `lastSyncedTuningSignatureRef` minus pressureSize. It alone governs the
  // committed-frame relight request (a pressureSize-only edit fills FUTURE
  // strokes and never re-bakes) and, like the full baseline, advances only
  // after a real bake (the relight run owns the write).
  const lastSyncedTuningRenderSignatureRef = useRef<string | null>(null);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const committedFrameRelightRef = useRef<SingleFlightRelight | null>(null);
  if (committedFrameRelightRef.current === null) {
    committedFrameRelightRef.current = createSingleFlightRelight(async () => {
      const launch = launchContextRef.current;
      if (!launch) return false;
      if (isPlayingRef.current) return false;
      if (draftMode.peek()) return false;
      // The Apply lane bakes with the document light resolved at bake time
      // (64-07) and mints no ledger entry — 64-18's gesture entry stays the
      // only light history.
      const lightAtRun = lightSignature(documentLight());
      const tuningAtRun = solidTuningSignature(documentSolidTuning());
      const tuningRenderAtRun = solidTuningRenderSignature(documentSolidTuning());
      const applied = await rotoScriptRef.current.applyAquarelleTimeline(
        getAquarelleEventsForFrame(launch.startFrame),
      );
      // Advance the last-seen light AND tuning only after a REAL bake: a busy
      // `false` (or a throw, swallowed by the controller) leaves them
      // unadvanced, so the next sync or gesture retries.
      if (applied) {
        lastSyncedLightSignatureRef.current = lightAtRun;
        lastSyncedTuningSignatureRef.current = tuningAtRun;
        lastSyncedTuningRenderSignatureRef.current = tuningRenderAtRun;
      }
      return applied;
    });
  }
  // 64-27 (WR-04): the relight gate. Playing and Draft are the persistent
  // refusal states, so the scheduler is TOLD about them instead of
  // discovering a busy `false`: a request made during one parks (ONE pending
  // request, no timer, no polling) and the blocked-to-idle edge drains it
  // exactly once through the same single-run-in-flight path a request takes.
  // A narrow lifecycle subscription — the signals are read through their
  // subscribing `.value` inside the effect, never in the render body and
  // never through `.peek()` — and the runner's two guards stay as defense
  // in depth for a state that flips back before the drain's run body runs.
  // A LAYOUT effect, not a passive one (WR-01): `isPlaying` is a PROP, so the
  // render body updates `isPlayingRef` at commit time, but a passive effect
  // flushes a task later. A request landing in that window would start a run
  // the runner's live guard refuses, spend the automatic follow-up on a second
  // refusal, and leave the blocking edge nothing to drain — the exact drop
  // this gate exists to prevent. A layout effect runs in the same commit task,
  // so the scheduler knows the block before any request can observe it. The
  // two signal states still notify synchronously through `effect()`.
  useLayoutEffect(() => {
    const dispose = effect(() => {
      const blocked = isPlaying || draftMode.value;
      committedFrameRelightRef.current?.setBlocked(blocked);
    });
    return () => dispose();
  }, [isPlaying]);
  // 64-18 (CR-02): the per-move write keeps the live sheet re-lighting, but
  // records NOTHING — one drag would otherwise evict the ledger and clear
  // redo on every emitted value.
  const handleDocumentLightChange = (patch: Partial<PaintDocumentLight>): void => {
    const descriptor = writeDocumentLight(patch);
    if (descriptor && documentLightGestureRef.current === null) {
      documentLightGestureRef.current = descriptor;
    }
  };
  // 64-18 (CR-02): the release boundary. The final one-field patch lands
  // first (idempotent — a value already written returns a null descriptor),
  // the coalescer decides span-or-nothing against the LIVE document, and the
  // pending gesture clears in every branch.
  const handleDocumentLightCommit = (patch: Partial<PaintDocumentLight>): void => {
    writeDocumentLight(patch);
    const pending = documentLightGestureRef.current;
    documentLightGestureRef.current = null;
    const layerId = launchContext?.layerId;
    const coalesced = coalesceLightGesture(
      pending,
      layerId ? getEfxPaintDocument(layerId) ?? null : null,
    );
    if (coalesced) rotoMoveHistory.recordBackgroundEdit(coalesced);
    // 64-19 (CR-01 / MED-17): a real gesture changed the light — re-bake the
    // visible committed frame once, through the light-resolving Apply lane.
    if (coalesced) committedFrameRelightRef.current?.request();
  };
  // quick 261213-tpo (L6): the ONE tuning writer — the light writer's twin.
  const writeDocumentSolidTuning = (patch: Partial<PaintDocumentSolidTuning>): BackgroundEditDescriptor | null => {
    const layerId = launchContext?.layerId;
    if (!layerId) return null;
    const result = setDocumentSolidTuning(layerId, patch);
    return result.ok ? result.descriptor : null;
  };
  // quick 261213-tpo (L6): hydrate the live SolidTuning mirror from the
  // document. The mirror is the engine's session projection (AquarelleCanvasLayer
  // feeds it to Engine.setSolidTuning every tick) — the document stays the ONE
  // tuning state. setAquarelleSolidTuning clamps to the same band table and
  // compare-gates its write, so a no-op hydration never re-renders.
  const hydrateSolidTuningFromDocument = useCallback((): void => {
    const layerId = launchContextRef.current?.layerId;
    if (!layerId) return;
    const document = getEfxPaintDocument(layerId);
    if (!document) return;
    setAquarelleSolidTuning(document.solidTuning ?? DEFAULT_SOLID_TUNING);
  }, []);
  // quick 261213-tpo (L6): mount hydration — a reopened project paints with
  // its committed tuning before any edit, and the relight baseline starts from
  // it (hydration itself never bakes). One-shot: the document is read once per
  // mount; later syncs own the diffs.
  useEffect(() => {
    const layerId = launchContextRef.current?.layerId;
    if (!layerId) return;
    const document = getEfxPaintDocument(layerId);
    if (!document) return;
    setAquarelleSolidTuning(document.solidTuning ?? DEFAULT_SOLID_TUNING);
    lastSyncedTuningSignatureRef.current = solidTuningSignature(document.solidTuning);
    lastSyncedTuningRenderSignatureRef.current = solidTuningRenderSignature(document.solidTuning);
  }, []);
  // quick 261213-tpo (L6): the per-move tuning write re-tunes the LIVE sheet
  // through the session mirror on the same turn (the engine compare-gates the
  // repaint), records NOTHING per move, and parks the gesture's first
  // descriptor for the release boundary.
  const handleDocumentSolidTuningChange = (patch: Partial<PaintDocumentSolidTuning>): void => {
    const descriptor = writeDocumentSolidTuning(patch);
    setAquarelleSolidTuning(patch);
    if (descriptor && documentSolidTuningGestureRef.current === null) {
      documentSolidTuningGestureRef.current = descriptor;
    }
  };
  // quick 261213-tpo (L6): the release boundary — the light commit's exact
  // law: the final patch lands first (idempotent), the coalescer decides
  // span-or-nothing against the LIVE document, the pending gesture clears in
  // every branch, and a real span records ONE ledger entry and requests ONE
  // relight.
  const handleDocumentSolidTuningCommit = (patch: Partial<PaintDocumentSolidTuning>): void => {
    writeDocumentSolidTuning(patch);
    setAquarelleSolidTuning(patch);
    const pending = documentSolidTuningGestureRef.current;
    documentSolidTuningGestureRef.current = null;
    const layerId = launchContext?.layerId;
    const coalesced = coalesceTuningGesture(
      pending,
      layerId ? getEfxPaintDocument(layerId) ?? null : null,
    );
    if (coalesced) rotoMoveHistory.recordBackgroundEdit(coalesced);
    // pressure-size-rerender (2026-12-21): the relight request is gated on the
    // RENDER tuning signature — a pressureSize-only gesture is a brush
    // setting for FUTURE strokes only (each stroke records its own value), so
    // it records the ledger entry and never re-bakes the committed frame.
    if (
      coalesced
      && tuningChangeNeedsRelight(
        solidTuningRenderSignature(coalesced.before.solidTuning),
        coalesced.after.solidTuning,
      )
    ) {
      committedFrameRelightRef.current?.request();
    }
  };
  // 56-05 (PAPER-03 / D-10): the shared-panel Paper section's paper-id port —
  // display-class edit through the store's paper-id setter (fond + change
  // token). Transparent / White route through handleBackgroundChange.
  // 2026-11-02 (user decision): the paper id is a display choice, not an
  // undoable edit — only the grain pair enters the ledger.
  const handlePaperIdChange = (paperId: string) => {
    const layerId = launchContext?.layerId;
    if (layerId) physicPaintStore.setPaperId(layerId, paperId);
    setBackground(paperId as StudioBackgroundMode);
  };
  // key-spacing-script-loss (brush + quick-261024-m20 watercolor): both session
  // stores follow the physical key IDENTITY. Force-spacing rewrites appFrames
  // but keeps key IDs, so a successful accepted replace remaps every captured
  // frame and every recorded watercolor stroke onto its surviving key's new
  // frame. Only keys that disappeared are dropped from the SESSION — the
  // snapshot's retained union keeps them in the file. The watercolor remap is
  // session-only; a null result (malformed layout) leaves it untouched (fail
  // closed), while the brush ledger falls back to the 261023-g4p fail-closed
  // prune for that impossible-after-validation case.
  const applyScriptRecordRemaps = (
    beforeRecords: readonly { keyId: string; appFrame: number }[],
    nextRecords: readonly { keyId: string; appFrame: number }[],
  ) => {
    remapAquarelleScriptsForRecords(beforeRecords, nextRecords);
  };
  const replacePhysicalRecordsWithOwnership = (
    layerId: string,
    records: readonly PhysicPaintRotoRealKeyRecord[],
    interpolation: PhysicPaintRotoInterpolationState,
  ) => {
    const beforeRecords = physicPaintStore.getRotoRealKeyRecords(layerId, studioActiveTrackId());
    const currentLoopClips = physicPaintStore.getRotoPhysicalLoopClips(layerId, studioActiveTrackId());
    const currentIncomingBreaks = physicPaintStore.getRotoPhysicalIncomingInterpolationBreakKeyIds(layerId, studioActiveTrackId());
    const currentGroupOverrides = physicPaintStore.getRotoGroupOverrideRecords(layerId, studioActiveTrackId());
    const nextRevision = buildPhysicPaintRotoPhysicalRevision(
      records,
      interpolation,
      currentLoopClips,
      currentIncomingBreaks,
      currentGroupOverrides,
    );
    if (buildPhysicPaintRotoPhysicalRevision(
      beforeRecords,
      physicPaintStore.getRotoPhysicalInterpolationState(layerId, studioActiveTrackId()),
      currentLoopClips,
      currentIncomingBreaks,
      currentGroupOverrides,
    ) === nextRevision) {
      const identicalRevisionResult = physicPaintStore.replaceRotoPhysicalRecords(layerId, studioActiveTrackId(), records, interpolation, physicPaintStore.getRotoPhysicalCapacity(layerId, studioActiveTrackId()));
      if (identicalRevisionResult.ok) applyScriptRecordRemaps(beforeRecords, records);
      return identicalRevisionResult;
    }
    const repaintBase = cachedRotoRepaintBaseFrameRef.current;
    const realKeyOwnedReference = repaintBase && beforeRecords.some((record) => record.appFrame === repaintBase.appFrame)
      ? { url: cachedRotoReferenceUrlRef.current, cachedRepaintBase: repaintBase }
      : { url: null, cachedRepaintBase: null };
    const ownership = rebuildRotoPhysicalOwnership({
      beforeRecords,
      afterRecords: records,
      contentRevision: nextRevision,
      snapshot: {
        frameStates: rotoEditBuffer.bufferRef.current.frameStates,
        previewFrames: rotoEditBuffer.bufferRef.current.previewFrames,
        capturedFrames: rotoEditBuffer.bufferRef.current.capturedFrames,
        confirmedFrames: rotoPersistence.confirmedFramesRef.current,
        dirtyFrames: rotoEditBuffer.bufferRef.current.dirtyFrames,
        liveOverlayActionCounts: rotoEditBuffer.bufferRef.current.liveOverlayActionCounts,
        editableFrames: rotoEditableFramesRef.current,
        reference: realKeyOwnedReference,
      },
    });
    if (!ownership.ok) return { ok: false as const, error: ownership.error };
    const result = physicPaintStore.replaceRotoPhysicalRecords(layerId, studioActiveTrackId(), records, interpolation, physicPaintStore.getRotoPhysicalCapacity(layerId, studioActiveTrackId()));
    if (!result.ok) return result;
    applyScriptRecordRemaps(beforeRecords, records);
    const next = ownership.value;
    rotoEditBuffer.replaceFrameStates(next.frameStates);
    rotoEditBuffer.replacePreviewFrames(next.previewFrames);
    rotoEditBuffer.bufferRef.current.capturedFrames = next.capturedFrames;
    rotoEditBuffer.replaceDirtyFrames(next.dirtyFrames);
    rotoEditBuffer.bufferRef.current.liveOverlayActionCounts = next.liveOverlayActionCounts;
    rotoEditableFramesRef.current = next.editableFrames;
    rotoEditBuffer.setEditableFrameList(() => next.editableFrames);
    rotoPersistence.confirmedFramesRef.current = next.confirmedFrames;
    cachedRotoReferenceUrlRef.current = next.reference.url;
    cachedRotoRepaintBaseFrameRef.current = next.reference.cachedRepaintBase;
    setCachedRotoReferenceUrl(next.reference.url);
    setCachedRotoRepaintBaseFrame(next.reference.cachedRepaintBase);
    return result;
  };
  const replacePhysicalDocumentWithOwnership = (
    layerId: string,
    document: PhysicPaintRotoPhysicalDocument,
    leaseToken: PhysicPaintRotoPhysicalOperationLeaseToken,
  ) => {
    const beforeDocument = physicPaintStore.getRotoPhysicalDocument(layerId, studioActiveTrackId());
    const beforeRecords = beforeDocument?.realKeyRecords ?? physicPaintStore.getRotoRealKeyRecords(layerId, studioActiveTrackId());
    // Direct auto-paint creates the key while the empty frame is already
    // dirty/live-overlay in the child. That provisional state cannot be remapped
    // by pre-state identity; the accepted key owns the frame now.
    const beforeFrames = new Set(beforeRecords.map((record) => record.appFrame));
    const addedKeyFrames = document.realKeyRecords
      .filter((record) => !beforeFrames.has(record.appFrame))
      .map((record) => record.appFrame);
    const repaintBase = cachedRotoRepaintBaseFrameRef.current;
    const realKeyOwnedReference = repaintBase && beforeRecords.some((record) => record.appFrame === repaintBase.appFrame)
      ? { url: cachedRotoReferenceUrlRef.current, cachedRepaintBase: repaintBase }
      : { url: null, cachedRepaintBase: null };
    const snapshotFrames = [
      ...rotoEditBuffer.bufferRef.current.frameStates.keys(),
      ...rotoEditBuffer.bufferRef.current.previewFrames.keys(),
      ...rotoEditBuffer.bufferRef.current.capturedFrames.keys(),
      ...rotoPersistence.confirmedFramesRef.current.keys(),
      ...rotoEditBuffer.bufferRef.current.dirtyFrames,
      ...rotoEditBuffer.bufferRef.current.liveOverlayActionCounts.keys(),
      ...rotoEditableFramesRef.current,
      ...(repaintBase ? [repaintBase.appFrame] : []),
    ];
    const ownership = rebuildRotoPhysicalOwnership({
      beforeRecords,
      afterRecords: document.realKeyRecords,
      contentRevision: document.revision,
      discardUnownedAppFrames: [
        ...(beforeDocument
          ? collectDiscardableRotoGroupOwnedFrames({
              beforeDocument,
              afterDocument: document,
              snapshotFrames,
            })
          : []),
        ...addedKeyFrames,
      ],
      snapshot: {
        frameStates: rotoEditBuffer.bufferRef.current.frameStates,
        previewFrames: rotoEditBuffer.bufferRef.current.previewFrames,
        capturedFrames: rotoEditBuffer.bufferRef.current.capturedFrames,
        confirmedFrames: rotoPersistence.confirmedFramesRef.current,
        dirtyFrames: rotoEditBuffer.bufferRef.current.dirtyFrames,
        liveOverlayActionCounts: rotoEditBuffer.bufferRef.current.liveOverlayActionCounts,
        editableFrames: rotoEditableFramesRef.current,
        reference: realKeyOwnedReference,
      },
    });
    if (!ownership.ok) return { ok: false as const, error: ownership.error };
    const result = physicPaintStore.replaceRotoPhysicalDocument(layerId, studioActiveTrackId(), document, leaseToken);
    if (!result.ok) return result;
    applyScriptRecordRemaps(beforeRecords, document.realKeyRecords);
    const next = ownership.value;
    rotoEditBuffer.replaceFrameStates(next.frameStates);
    rotoEditBuffer.replacePreviewFrames(next.previewFrames);
    rotoEditBuffer.bufferRef.current.capturedFrames = next.capturedFrames;
    rotoEditBuffer.replaceDirtyFrames(next.dirtyFrames);
    rotoEditBuffer.bufferRef.current.liveOverlayActionCounts = next.liveOverlayActionCounts;
    rotoEditableFramesRef.current = next.editableFrames;
    rotoEditBuffer.setEditableFrameList(() => next.editableFrames);
    rotoPersistence.confirmedFramesRef.current = next.confirmedFrames;
    cachedRotoReferenceUrlRef.current = next.reference.url;
    cachedRotoRepaintBaseFrameRef.current = next.reference.cachedRepaintBase;
    setCachedRotoReferenceUrl(next.reference.url);
    setCachedRotoRepaintBaseFrame(next.reference.cachedRepaintBase);
    return result;
  };
  // 3.3/3.6: the engine state is the WATERCOLOR document snapshot — never the
  // eframe document (`EfxPaintDocument` is the app document, a different type).
  const physicalEditCoordinator = useRotoPhysicalEditCoordinator<RotoEditableState>({
    // 261027-klx: the watercolor port is the coordinator's ONE engine seam.
    engine: aquarelleEnginePortRef.current,
    records: {
      getRecords: (layerId) => physicPaintStore.getRotoRealKeyRecords(layerId, studioActiveTrackId()),
      getDocument: (layerId) => physicPaintStore.getRotoPhysicalDocument(layerId, studioActiveTrackId()),
      replaceDocument: replacePhysicalDocumentWithOwnership,
      getInterpolation: (layerId) => physicPaintStore.getRotoPhysicalInterpolationState(layerId, studioActiveTrackId()),
      getCapacity: (layerId) => physicPaintStore.getRotoPhysicalCapacity(layerId, studioActiveTrackId()),
      // Quick 261019-mj2: child-realm only. The coordinator raises this mirror
      // just far enough to stage a gap insert that opens a tail slot; the
      // parent bridge owns the FX span extension and the parent mirror.
      raiseCapacity: (layerId, capacity) => physicPaintStore.setRotoPhysicalCapacity(
        layerId,
        studioActiveTrackId(),
        capacity,
      ),
      getLoopClips: (layerId) => physicPaintStore.getRotoPhysicalLoopClips(layerId, studioActiveTrackId()),
      getRailMotions: (layerId, trackId) => physicPaintStore.getRotoPhysicalRailMotions(layerId, trackId),
      getIncomingInterpolationBreakKeyIds: (layerId) => physicPaintStore.getRotoPhysicalIncomingInterpolationBreakKeyIds(layerId, studioActiveTrackId()),
      replaceIncomingInterpolationBreakKeyIds: (layerId, keyIds) => (
        physicPaintStore.replaceRotoPhysicalIncomingInterpolationBreakKeyIds(layerId, studioActiveTrackId(), keyIds)
      ),
      replaceLoopClips: (layerId, loopClips) => physicPaintStore.replaceRotoPhysicalLoopClips(layerId, studioActiveTrackId(), loopClips),
      replaceRecords: replacePhysicalRecordsWithOwnership,
    },
    buffer: {
      get frameStates() { return rotoEditBuffer.bufferRef.current.frameStates; },
      get previewFrames() { return rotoEditBuffer.bufferRef.current.previewFrames; },
      get capturedFrames() { return rotoEditBuffer.bufferRef.current.capturedFrames; },
      get confirmedFrames() { return rotoPersistence.confirmedFramesRef.current; },
      get dirtyFrames() { return rotoEditBuffer.bufferRef.current.dirtyFrames; },
      get liveOverlayActionCounts() { return rotoEditBuffer.bufferRef.current.liveOverlayActionCounts; },
      get editableFrames() { return rotoEditableFramesRef.current; },
      replaceFrameStates: (frames) => { rotoEditBuffer.replaceFrameStates(frames as Map<number, RotoEditableState>); },
      replacePreviewFrames: (frames) => { rotoEditBuffer.replacePreviewFrames(frames as Map<number, RenderedFramePayload>); },
      replaceCapturedFrames: (frames) => { rotoEditBuffer.bufferRef.current.capturedFrames = new Map(frames) as Map<number, RenderedFramePayload>; },
      replaceConfirmedFrames: (frames) => { rotoPersistence.confirmedFramesRef.current = new Map(frames) as Map<number, RenderedFramePayload>; },
      replaceDirtyFrames: (frames) => { rotoEditBuffer.replaceDirtyFrames(new Set(frames)); },
      replaceLiveOverlayActionCounts: (counts) => { rotoEditBuffer.bufferRef.current.liveOverlayActionCounts = new Map(counts); },
      setEditableFrameList: (frames) => { rotoEditableFramesRef.current = [...frames]; rotoEditBuffer.setEditableFrameList(() => [...frames]); },
      evictAcceptedFrames: (frames) => {
        const affected = new Set(frames);
        for (const frame of affected) {
          rotoEditBuffer.bufferRef.current.frameStates.delete(frame);
          rotoEditBuffer.bufferRef.current.previewFrames.delete(frame);
          rotoEditBuffer.bufferRef.current.capturedFrames.delete(frame);
          rotoEditBuffer.bufferRef.current.dirtyFrames.delete(frame);
          rotoEditBuffer.bufferRef.current.liveOverlayActionCounts.delete(frame);
          rotoPersistence.confirmedFramesRef.current.delete(frame);
        }
        rotoEditableFramesRef.current = rotoEditableFramesRef.current.filter((frame) => !affected.has(frame));
        rotoEditBuffer.setEditableFrameList((editable) => editable.filter((frame) => !affected.has(frame)));
      },
    },
    selection: {
      getSelectedKeyId: () => selectedKeyId.value,
      setSelectedKeyId: (keyId) => { selectedKeyId.value = keyId; },
      getCurrentAppFrame: () => currentFrame,
      setCurrentAppFrame: (frame) => {
        const launch = launchContextRef.current;
        if (launch) physicPaintStore.setRotoPhysicalSelection(launch.layerId, studioActiveTrackId(), selectedKeyId.value, frame);
        setLaunchContext((current) => current ? { ...current, startFrame: frame } : current);
      },
    },
    reference: {
      getCachedReference: () => ({ url: cachedRotoReferenceUrlRef.current, cachedRepaintBase: cachedRotoRepaintBaseFrameRef.current }),
      setCachedReference: (reference) => {
        cachedRotoReferenceUrlRef.current = reference.url;
        cachedRotoRepaintBaseFrameRef.current = reference.cachedRepaintBase;
        setCachedRotoReferenceUrl(reference.url);
        setCachedRotoRepaintBaseFrame(reference.cachedRepaintBase);
      },
      reconcileCurrentFrame: (appFrame) => {
        // Direct-paint auto-key (261021 first-stroke loss): the promoted key is
        // BLANK while the stroke that triggered the promotion still owns the
        // canvas. Painting that base here runs engine.clear(true) and the
        // atomic dry clear when the blank image lands — the first stroke
        // vanished the moment the key appeared. Keep the live engine; pin the
        // blank frame as the capture merge base so the stroke is merged onto
        // it. The accepted-settlement branch re-pins the same base.
        const pendingPromotion = pendingFirstPaintTargetRef.current;
        const launchForPromotion = launchContextRef.current;
        if (
          pendingPromotion?.source === 'auto-key-paint'
          && launchForPromotion
          && pendingPromotion.launchOperationId === launchForPromotion.operationId
          && pendingPromotion.layerId === launchForPromotion.layerId
          && pendingPromotion.appFrame === appFrame
        ) {
          if (pendingPromotion.blankFrame) {
            cachedRotoRepaintBaseFrameRef.current = pendingPromotion.blankFrame;
            setCachedRotoRepaintBaseFrame(pendingPromotion.blankFrame);
          }
          return;
        }
        // regression-refresh-multi-paint: the acceptance paint is the FINAL
        // preview-base paint of the completion. It is tagged with the ACCEPTED
        // document's CONTENT token (Layer 2), so a stale async decode/apply —
        // or a later-issued paint of OLDER content (a stale frame) — can never
        // paint over it: the engine's preview-base seam drops any settle whose
        // token is below the applied one. Its cache-miss decode can still be
        // superseded inside the decode window (wide for many-stroke PNGs) with
        // no later paint issued — the canvas would keep the pre-apply image
        // until an unrelated repaint. The generation-aware guard repairs
        // exactly that outcome, and ONLY while the newest token has not landed.
        // The reconcile ALWAYS paints: max(acceptedToken, applied) is never
        // below the applied gate, and the accepted token is the newest
        // content-derived token assigned (equal re-issues re-paint the same
        // content idempotently).
        const acceptedContentToken = rotoPreviewBaseContentToken();
        const currentAppliedGeneration = previewBasePort.getAppliedPreviewBaseContentToken();
        const generation = Math.max(acceptedContentToken, currentAppliedGeneration ?? 0);
        // Synchronous on purpose (52.1): the reconcile is ALSO what refreshes
        // cachedRotoRepaintBaseFrame, which the next stroke's live-pixel
        // capture needs as its merge base. Deferring it left the base stale and
        // every fresh-key stroke re-encoded the full frame (base=no, 390-511ms)
        // instead of a ~4ms merge.
        loadCachedRotoReferenceFrame(
          appFrame,
          previewBasePort,
          undefined,
          true,
          generation,
        );
      },
    },
    // 3.6 (261027-klx): the narrow AquarelleEnginePort is the ONLY engine
    // state seam (snapshot/restore). The port is null until the canvas mount
    // publishes it and null again on teardown, so both reads are guarded.
    engineState: {
      saveEngineState: () => aquarelleEnginePortRef.current?.snapshot() ?? null,
      loadEngineState: (state) => { aquarelleEnginePortRef.current?.restore(state); },
    },
    launch: {
      getLaunchContext: () => launchContextRef.current,
      getActiveTrackId: (layerId) => getEfxPaintDocument(layerId)?.activeTrackId ?? '',
      setLaunchContextStartFrame: (frame) => { setLaunchContext((current) => current ? { ...current, startFrame: frame } : current); },
      setLaunchContextCachedFrames: (_frames, options) => {
        rotoPersistence.syncCurrentPhysicalDocument(options);
      },
    },
    paint: {
      // 3.6: watercolor has no pending-finalization queue — the ledger is
      // already synchronous, so this is the port's injected no-op.
      flushPendingStrokeFinalizations: () => { rotoMutationPort.flushPendingStrokeFinalizations?.(); },
      flushLivePixels: (appFrame) => rotoPersistence.flushLivePixels(appFrame),
    },
    lease: {
      acquire: (projectContextId, layerId) => (
        physicPaintStore.acquireRotoPhysicalOperationLease(projectContextId, layerId, studioActiveTrackId())
      ),
      release: (token) => physicPaintStore.releaseRotoPhysicalOperationLease(token),
      transferToRecovery: (token) => (
        physicPaintStore.transferRotoPhysicalOperationLeaseToRecovery(token)
      ),
    },
    bridge: {
      getBridgeMode: () => bridgeModeRef.current,
      // studio-realm-divergence (nature: contract): push the pending structural
      // document sync BEFORE the physical edit's revision gate runs on the main
      // window. A structural change (track create, paint, rename) only sets the
      // child's sync-dirty flag; the push itself is debounced. Without this
      // flush the main window validates `expectedRevision` against a state that
      // predates the change and rejects every edit with "Roto physical revision
      // became stale before commit" — until some unrelated action (a cross-track
      // move's publishDocumentSync) happens to push first.
      sendPhysicalEditPayload: async (payload) => {
        await flushDocumentSyncRef.current();
        await sendPhysicPaintApplyPayload(payload, bridgeModeRef.current);
      },
    },
    settlement: {
      registerPendingSettlement: () => {},
      clearPendingSettlement: () => {},
    },
    status: {
      setApplyStatus,
      setConciseMessage: (message) => {
        setApplyMessage(message);
      },
      setLastError,
      logDiagnostic: (message) => {
        console.error('[PhysicsPaintStudio] physical edit:', message);
      },
    },
  });
  groupFramePaintExecuteRef.current = (executeInput) => (
    physicalEditCoordinator.executePhysicalEdit(executeInput as unknown as RotoPhysicalEditCoordinatorExecuteInput<RotoEditableState>)
  );
  groupLifecycleDeleteExecuteRef.current = async (target) => {
    const launch = launchContextRef.current;
    if (!launch) return false;
    const executeInput: RotoGroupLifecycleDeleteExecuteInput = {
      operationKind: target.operationKind,
      expectedLaunch: {
        operationId: launch.operationId,
        layerId: launch.layerId,
      },
      groupId: target.groupId,
      appFrame: target.appFrame,
    };
    const accepted = await dispatchAndWaitForAcceptedRotoPhysicalEdit(
      physicalEditCoordinator.pendingOperationId,
      physicalEditCoordinator.acceptedOutput,
      () => physicalEditCoordinator.executePhysicalEdit(executeInput),
    );
    if (accepted === null) return false;

    selectedLoopClipIds.value = target.operationKind === 'delete-group' || target.onlyOccurrence
      ? selectedLoopClipIds.peek().filter((groupId) => groupId !== target.groupId)
      : selectedLoopClipIds.peek();
    if (selectedLoopClipIds.value.length === 0) loopSelectionAnchorId.value = null;
    // 261031-vbo (Quick C1): a merged Standard Rail keeps its stored mode, so
    // the success copy classifies the clip rather than reading `mode` alone.
    const deletedGroupClip = rotoLoopClips.find((clip) => clip.loopId === target.groupId);
    const deletedRailType = classifyLoopClipRailKind(deletedGroupClip) === 'standard'
      ? 'Standard'
      : deletedGroupClip?.mode === 'static' ? 'Static' : 'Motion';
    setApplyMessage(target.operationKind === 'delete-group'
      ? `Deleted ${deletedRailType} Rail at F${target.phaseOrigin}.`
      : `Deleted F${target.appFrame} from Rail at F${target.phaseOrigin}.`);
    return accepted !== null;
  };
  railSetDeleteExecuteRef.current = async (target) => {
    const launch = launchContextRef.current;
    if (!launch) return false;
    const executeInput: RotoRailSetDeleteExecuteInput = {
      operationKind: 'delete-rails',
      expectedLaunch: {
        operationId: launch.operationId,
        layerId: launch.layerId,
      },
      members: target.members,
    };
    const accepted = await dispatchAndWaitForAcceptedRotoPhysicalEdit(
      physicalEditCoordinator.pendingOperationId,
      physicalEditCoordinator.acceptedOutput,
      () => physicalEditCoordinator.executePhysicalEdit(executeInput),
    );
    return accepted !== null;
  };
  // 43.6-08 (quick 260820-bjw): the child submits the frozen copy payload via
  // the SAME coordinator; the shared pure `proposeRails` reproduces the exact
  // proposal on the child side (and the parent bridge recomputes from the
  // `paste` semantic delta). 'duplicate' derives its destination from document
  // facts, so no destination is carried — mirror railSetDeleteExecuteRef.
  railSetPasteExecuteRef.current = async (input) => {
    const launch = launchContextRef.current;
    if (!launch) return false;
    const executeInput: RotoRailSetPasteExecuteInput = {
      operationKind: 'paste',
      expectedLaunch: {
        operationId: launch.operationId,
        layerId: launch.layerId,
      },
      payload: input.payload,
      placementMode: input.placementMode,
      ...(input.destinationAppFrame !== undefined
        ? { destinationAppFrame: input.destinationAppFrame }
        : {}),
    };
    const accepted = await dispatchAndWaitForAcceptedRotoPhysicalEdit(
      physicalEditCoordinator.pendingOperationId,
      physicalEditCoordinator.acceptedOutput,
      () => physicalEditCoordinator.executePhysicalEdit(executeInput),
    );
    return accepted !== null;
  };

  const rotoTimelineActions = useRotoTimelineActions({
    getModel: () => rotoTimelineModel.view.value.model,
    getStoreRealKeyFrames: () => launchContext ? selectRealCachedRotoSourceFrameNumbers(latestRotoFramesRef.current) : [],
    getCurrentSettings: () => launchContext ? physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, studioActiveTrackId()) : { enabled: false, inBetweenCount: 1, mode: 'duplicate', deform: 0, position: 0, rotation: 0, scale: 0 },
    setInterpolationSettings: (settings) => {
      if (!launchContext) return settings;
      physicPaintStore.setRotoInterpolationSettings(launchContext.layerId, studioActiveTrackId(), settings);
      return physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, studioActiveTrackId());
    },
    getStoreRotoFrames: () => launchContext ? physicPaintStore.getRotoCacheFrames(launchContext.layerId, studioActiveTrackId()) : [],
    getFailureStatus: () => launchContext ? physicPaintStore.getRotoInterpolationFailureStatus(launchContext.layerId, studioActiveTrackId()) : null,
    getRotoKeyRecords: () => rotoKeyRecords,
    getRotoInterpolationState: () => rotoInterpolationState,
    getRotoLoopClips: () => launchContext ? physicPaintStore.getRotoPhysicalLoopClips(launchContext.layerId, studioActiveTrackId()) : [],
    // 59-18 (G3/CR-01): the copy builder reads the SAME active track that
    // produced the records and loop clips above, resolved at call time.
    getRotoRailMotions: () => launchContext ? physicPaintStore.getRotoPhysicalRailMotions(launchContext.layerId, studioActiveTrackId()) : PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY,
    getRotoGroupOverrideRecords: () => launchContext
      ? physicPaintStore.getRotoPhysicalDocument(launchContext.layerId, studioActiveTrackId())?.groupOverrideRecords ?? []
      : [],
    getPhysicalCells: () => rotoTimelineModel.physicalCells.value,
    getSelectedKeyId: () => selectedKeyId.value,
    getSelectedKeyIds: () => selectedKeyIds.value,
    getSelectedKeyRail: () => effectiveSelectedRotoKeyRail,
    getSelectedLoopClipIds: () => effectiveRotoLoopClipSelection?.selectedLoopClipIds ?? [],
    getRailSetMembers: () => effectiveRailSetMembers,
    getSelectedLoopRailDisplayName: (loopId) => {
      const range = rotoTimelineModel.loopResolutionContext.value?.ranges.find((candidate) => candidate.loopId === loopId);
      const clip = rotoLoopClips.find((candidate) => candidate.loopId === loopId);
      if (!range || !clip) return null;
      const sourceScriptName = clip.scriptId
        ? loopScriptRows.find((row) => row.id === clip.scriptId)?.name ?? null
        : null;
      return projectPhysicsPaintLoopClipPresentation(range, clip, sourceScriptName).displayName;
    },
    getRotoSpacingSelection: () => reconcilePhysicsPaintRotoSpacingSelection(
      rotoSpacingSelection.peek(),
      (launchContextRef.current ? physicPaintStore.getRotoPhysicalLoopClips(launchContextRef.current.layerId, studioActiveTrackId()) : [])
        .filter((loopClip) => {
          const currentKeyIds = new Set(launchContextRef.current ? physicPaintStore.getRotoRealKeyRecords(launchContextRef.current.layerId, studioActiveTrackId()).map((record) => record.keyId) : []);
          return loopClip.sourceKeyIds.every((keyId) => currentKeyIds.has(keyId));
        })
        .map((loopClip) => ({ sourceKeyIds: loopClip.sourceKeyIds })),
    ),
    getCurrentAppFrame: () => currentFrame,
    navigateToAppFrame: (frame) => navigateToAppFrameRef.current(frame),
    getLaunchContext: () => launchContextRef.current,
    // 59-12: Motion commands address the LIVE active track, exactly like every
    // other store read in this hook. The carried launch snapshot's
    // activeTrackId is frozen at open time and names a stale track after a
    // track switch — which made Animate write where the timeline never reads.
    getActiveTrackId: (layerId) => getEfxPaintDocument(layerId)?.activeTrackId ?? '',
    // 59-12 UAT fix: arm the document sync on every Motion commit.
    markDocumentSyncDirty: () => motionDocumentSyncArmRef.current(),
    publishMotionDocumentSync: () => motionDocumentSyncPublishRef.current(),
    // An OPEN motion block is a rail context independent of the selection.
    getMotionBlockRailIdentity: () => railMotionExpandedSelection.value,
    getCapacity: () => launchContext ? physicPaintStore.getRotoPhysicalCapacity(launchContext.layerId, studioActiveTrackId()) : 1,
    getParentEndExclusive: () => launchContext
      ? physicPaintStore.getRotoPhysicalCapacity(launchContext.layerId, studioActiveTrackId())
      : 0,
    getIncomingInterpolationBreakKeyIds: () => launchContext
      ? physicPaintStore.getRotoPhysicalIncomingInterpolationBreakKeyIds(launchContext.layerId, studioActiveTrackId())
      : [],
    executePhysicalEdit: (executeInput) => physicalEditCoordinator.executePhysicalEdit(executeInput as RotoPhysicalEditCoordinatorExecuteInput<RotoEditableState>),
    pendingOperationId: physicalEditCoordinator.pendingOperationId,
    executeGroupLifecycleDelete: (target) => groupLifecycleDeleteExecuteRef.current(target),
    executeRailSetDelete: (target) => railSetDeleteExecuteRef.current(target),
    getRailSetClipboard: () => railSetClipboardReadRef.current(),
    setRailSetClipboard: (payload) => railSetClipboardWriteRef.current(payload),
    executeRailSetPaste: (input) => railSetPasteExecuteRef.current(input),
    requestSoleOccurrenceDeleteWarning: handleRequestSoleOccurrenceDeleteWarning,
    publishStatus: (message) => {
      lastRotoStatusMessageRef.current = message;
      setApplyMessage(message);
    },
    setApplyStatus,
    publishDiagnostic: (message) => { console.error('[PhysicsPaintStudio] physical edit:', message); },
  });
  const rotoPhysicalActions = rotoTimelineActions.physicalActions;
  // Quick 261019-mj2 Task 3 (D-01): the ONE promotion seam used by script
  // targets and the pointerdown self-promotion. It
  // builds the blank payload, assigns it to the pending entry BEFORE dispatch,
  // creates the key through addEmptyKey (persistent incoming interpolation
  // break), and only reports success for a live record created on this frame.
  promoteRotoPaintTargetRef.current = async (source) => {
    const launch = launchContextRef.current;
    // Quick 261019-mj2 UAT: never fail silently behind one generic sentence.
    // The LOG diagnostic names the failing branch plus the coordinator/status
    // reason that caused it.
    const fail = (
      branch: string,
      extra?: Omit<RotoPaintPromotionFailure, 'ok' | 'error' | 'diagnostic'>,
    ): RotoPaintPromotionFailure => {
      const failure = physicalEditCoordinator.failureOutput.peek();
      const presentation = physicalEditCoordinator.presentation.peek();
      const diagnostic = [
        branch,
        failure ? `reason=${failure.reason}` : null,
        presentation?.conciseMessage ?? null,
        lastRotoStatusMessageRef.current,
      ].filter((part): part is string => typeof part === 'string' && part.length > 0).join(' · ');
      console.error('[PhysicsPaintStudio] auto-key promotion failed:', diagnostic);
      return { ok: false, error: ROTO_AUTO_KEY_PROMOTION_ERROR, diagnostic, ...extra };
    };
    if (!launch || source.appFrame !== launch.startFrame) {
      return fail('launch-mismatch');
    }
    if (source.selectionKind === 'real-key') {
      return fail('real-key-source');
    }
    // 261027 UAT round 8: a promotion creates the key on the DOCUMENT's active
    // track. If the paint session belongs to a different track, promoting here
    // would create a key on the wrong track and bind the session's strokes to
    // it (the on-disk cross-track anchors). Refuse instead of crossing tracks.
    const promotionSessionTrackId = aquarelleSessionTrackIdRef.current;
    if (promotionSessionTrackId !== null && studioActiveTrackId() !== promotionSessionTrackId) {
      recordAquarelleRenderSplitEvent('session-track-mismatch', {
        stage: 'promotion',
        documentTrackId: studioActiveTrackId(),
        sessionTrackId: promotionSessionTrackId,
        appFrame: source.appFrame,
      });
      return fail('session-track-mismatch');
    }

    // Quick 261022-cfn Task 1: the ONE previous-real-key resolver shared with
    // + Key. A generated/interpolated cell clones the nearest previous real
    // key's paint and joins its rail; an empty cell starts blank but still
    // joins; unusable previous-key bytes on a generated cell fail closed.
    const resolution = resolvePreviousRealKeyBase({
      records: physicPaintStore.getRotoRealKeyRecords(launch.layerId, studioActiveTrackId()),
      cachedRotoFrames: latestRotoFramesRef.current,
    }, source.appFrame);
    if (source.selectionKind === 'generated-interpolation' && resolution.kind === 'unavailable') {
      return fail('previous-key-bytes-unavailable');
    }

    let baseFrame: RenderedFramePayload;
    let baseKind: 'clone' | 'blank';
    if (source.selectionKind === 'generated-interpolation' && resolution.kind === 'clone') {
      // Relabel only appFrame; frameIndex/bytes/width/height come from the
      // cloned previous real key, never from the displayed interpolated pixels.
      baseFrame = {
        frameIndex: resolution.payload.frameIndex,
        appFrame: source.appFrame,
        bytes: resolution.payload.bytes,
        ...(resolution.payload.width !== undefined ? { width: resolution.payload.width } : {}),
        ...(resolution.payload.height !== undefined ? { height: resolution.payload.height } : {}),
      };
      baseKind = 'clone';
    } else {
      try {
        baseFrame = await buildBlankRotoFrame(canvasWidth, canvasHeight, source.appFrame);
      } catch (error) {
        return fail(`blank-frame-failed: ${error instanceof Error ? error.message : String(error)}`);
      }
      baseKind = 'blank';
    }
    // A previous real key (cloned or unavailable-on-empty) continues its rail;
    // only the no-previous-key blank case opens a new segment.
    const joinPreviousRail = resolution.kind !== 'blank';
    const pendingEntry = pendingFirstPaintTargetRef.current;
    if (
      pendingEntry
      && pendingEntry.launchOperationId === launch.operationId
      && pendingEntry.layerId === launch.layerId
      && pendingEntry.appFrame === source.appFrame
    ) {
      // The reload suppression and the capture both read this as the frame's
      // repaint base — pin the base and its kind before the parent can accept.
      pendingEntry.blankFrame = baseFrame;
      pendingEntry.baseKind = baseKind;
    }

    let accepted: RotoPhysicalEditAcceptedOutput<RotoEditableState> | null;
    try {
      accepted = await dispatchAndWaitForAcceptedRotoPhysicalEdit(
        physicalEditCoordinator.pendingOperationId,
        physicalEditCoordinator.acceptedOutput,
        // Quick 260816-tv7: paint-on-empty promotion routes through addEmptyKey
        // so the new key owns a persistent incoming interpolation break
        // (broken-key contract) instead of a connected key.
        () => rotoTimelineActions.physicalKeyUtilities.addEmptyKey(
          source.appFrame,
          {
            frameIndex: baseFrame.frameIndex,
            appFrame: source.appFrame,
            bytes: baseFrame.bytes,
            ...(baseFrame.width !== undefined ? { width: baseFrame.width } : {}),
            ...(baseFrame.height !== undefined ? { height: baseFrame.height } : {}),
          },
          { joinPreviousRail },
        ),
      );
    } catch (error) {
      return fail(`dispatch-threw: ${error instanceof Error ? error.message : String(error)}`);
    }
    const currentLaunch = launchContextRef.current;
    if (!currentLaunch || currentLaunch.operationId !== launch.operationId) {
      return fail('launch-changed');
    }
    if (!accepted) return fail('no-acceptance');
    if (accepted.operationKind !== 'paste-key' || accepted.after.layerId !== launch.layerId) {
      return fail(`acceptance-shape: ${accepted.operationKind}`, {
        acceptedBefore: accepted.before,
        acceptedOperationId: accepted.operationId,
        acceptedSourceRevision: accepted.acceptedRevision,
      });
    }
    // The accepted document is the authority for "did a key land here" — the
    // live selection port can lag the acceptance, so never require
    // selectedAppFrame/selectedKeyId to agree before recognizing the key.
    const created = accepted.after.records.find((record) => record.appFrame === source.appFrame);
    const existedBefore = accepted.before.records.some((record) => record.appFrame === source.appFrame);
    if (!created || existedBefore) {
      return fail('created-key-missing', {
        acceptedBefore: accepted.before,
        acceptedOperationId: accepted.operationId,
        acceptedSourceRevision: accepted.acceptedRevision,
      });
    }
    // 261026 ordinary-key durable base: a promoted key is seeded with the base
    // frame, so record the SAME base the first capture will use (clone =
    // previous key's paint, blank = known-empty). Without this, the first
    // script bake on a promoted key would fail closed as UNKNOWN.
    if (!aquarelleDurableBaseByKeyRef.current.has(created.keyId)) {
      const promotedBase = baseKind === 'clone' ? new Uint8Array(baseFrame.bytes) : null;
      aquarelleDurableBaseByKeyRef.current.set(created.keyId, promotedBase);
      // Promotion records the base the key was seeded with — trusted.
      aquarelleRecoveredBaseKeyIdsRef.current.delete(created.keyId);
      recordAquarelleRenderSplitEvent('durable-base-record', {
        appFrame: created.appFrame,
        keyId: created.keyId,
        recorded: true,
        source: baseKind === 'clone' ? 'promotion-clone' : 'promotion-blank',
      }, promotedBase ? { baseInk: promotedBase } : undefined);
    }
    // 261027 UAT round 7: strokes painted on a fresh frame BEFORE this key
    // existed were recorded UNANCHORED and the restore law drops unanchored
    // strokes (on-disk evidence: 83 saved, 2 anchored). The new key now owns
    // every unanchored stroke of its frame — bind them immediately so the
    // very next save carries proof of ownership.
    const anchoredBackfill = anchorUnownedAquarelleStrokesForFrame(created.appFrame, created.keyId);
    if (anchoredBackfill > 0) {
      recordAquarelleRenderSplitEvent('anchor-backfill', {
        appFrame: created.appFrame,
        keyId: created.keyId,
        anchored: anchoredBackfill,
        source: 'auto-key-promotion',
      });
    }
    return { ok: true, keyId: created.keyId, appFrame: created.appFrame, blankFrame: baseFrame };
  };

  // Quick 261019-mj2 Task 3 (D-16): a promotion that yields no usable key must
  // never leave orphan paint or a silent blank key. Discard the completed
  // stroke once, reset a Water color sheet, replay the accepted command's
  // `before` snapshot when the child could not validate it, and surface the
  // error on the status capsule.
  const handleRotoPaintPromotionFailure = useCallback((
    result: RotoPaintPromotionFailure,
    pending: PendingRotoFirstPaintTarget,
  ) => {
    if (pendingFirstPaintTargetRef.current === pending) pendingFirstPaintTargetRef.current = null;
    autoKeyPromotionPaintExempt.value = false;
    // D-14: a rejected/failed promotion must never leave a held acceptance in
    // the composite ledger — the key is being discarded (replayed below).
    rotoMoveHistory.cancelAutoKeyPaintGroup();
    // 261027-klx: the discarded stroke lives on the Water color sheet only —
    // the reset below is the single cleanup seam (engine-1 undo/clear is gone).
    if (activeModule.value === 'watercolor') {
      aquarelleResetSheetRef.current?.();
      aquarelleMergeBaseRef.current = null;
    }
    setApplyStatus('error');
    setApplyMessage(result.error);
    setLastError(result.diagnostic ?? result.error);
    const acceptedBefore = result.acceptedBefore;
    const acceptedOperationId = result.acceptedOperationId;
    const acceptedSourceRevision = result.acceptedSourceRevision;
    const launch = launchContextRef.current;
    if (
      acceptedBefore
      && acceptedOperationId
      && acceptedSourceRevision
      && launch
      && launch.operationId === acceptedBefore.launchOperationId
      && launch.layerId === acceptedBefore.layerId
    ) {
      // Undo replay of the just-accepted key: the parent ledger still owns the
      // command, so the replay is authorized and restores the exact before set.
      void physicalEditCoordinator.executePhysicalEdit({
        proposal: buildReplayProposal(acceptedBefore as unknown as RotoPhysicalEditSnapshot<unknown>),
        expectedLaunch: { operationId: launch.operationId, layerId: launch.layerId },
        operationKind: 'undo',
        selectedKeyId: acceptedBefore.selectedKeyId,
        selectedAppFrame: acceptedBefore.selectedAppFrame,
        replayTargetSnapshot: acceptedBefore,
        historyProvenance: {
          historyCommandId: acceptedOperationId,
          historyDirection: 'undo',
          sourceRevision: acceptedSourceRevision,
          targetRevision: snapshotRevision(acceptedBefore),
        },
      }).catch((error) => {
        console.error('[PhysicsPaintStudio] Auto-key promotion replay failed', error);
      });
    }
  }, [physicalEditCoordinator, setApplyMessage, setApplyStatus, setLastError]);

  // Starts the promotion and owns the pending entry consumed by both capture
  // paths. The promise resolves exactly once; the exemption clears on settle.
  const startRotoPaintPromotion = (input: {
    source: RotoPaintPromotionSource;
    appFrame: number;
    selectionKind: 'empty' | 'generated-interpolation';
  }): Promise<RotoPaintPromotionResult> => {
    const launch = launchContextRef.current;
    if (!launch) return Promise.resolve({ ok: false, error: ROTO_AUTO_KEY_PROMOTION_ERROR });
    let resolvePending!: (result: RotoPaintPromotionResult) => void;
    const promise = new Promise<RotoPaintPromotionResult>((resolve) => { resolvePending = resolve; });
    const pending: PendingRotoFirstPaintTarget = {
      launchOperationId: launch.operationId,
      layerId: launch.layerId,
      appFrame: input.appFrame,
      source: input.source,
      blankFrame: null,
      baseKind: 'blank',
      promise,
      completedMutationObserved: false,
    };
    pendingFirstPaintTargetRef.current = pending;
    autoKeyPromotionPaintExempt.value = true;
    void promoteRotoPaintTargetRef.current(input)
      .then(resolvePending)
      .catch(() => resolvePending({ ok: false, error: ROTO_AUTO_KEY_PROMOTION_ERROR }));
    void promise.then((result) => {
      autoKeyPromotionPaintExempt.value = false;
      if (!result.ok) {
        handleRotoPaintPromotionFailure(result, pending);
        return;
      }
      // SUCCESS: the capture paths already captured this entry by closure (they
      // await the same promise), so releasing the ref here is safe — and it is
      // REQUIRED for the Create key button, whose promotion has no stroke to
      // trigger a capture-side cleanup. A later stroke on the now-real key must
      // never await this settled promotion and merge onto its blank base.
      if (pendingFirstPaintTargetRef.current === pending) pendingFirstPaintTargetRef.current = null;
    });
    return promise;
  };

  // 261031-qps (Quick B): ONE durable-base authority wiring shared by every
  // script path. The persisted/session split mirrors the snapshot: a base
  // recovered this launch is MARKED and must stay session-only, so it never
  // answers the persisted arm. `hasRecordedStrokes` is the STROKES-ONLY probe —
  // the Dry-inclusive frame events must never decide a base (a Dry-only
  // timeline still pins the raster under it).
  const toScriptBaseBuffer = (bytes: Uint8Array): ArrayBuffer => {
    if (bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength) {
      return bytes.buffer as ArrayBuffer;
    }
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return copy.buffer;
  };
  const readScriptBaseEntry = (keyId: string): ScriptBaseEntry | undefined => {
    const map = aquarelleDurableBaseByKeyRef.current;
    if (!map.has(keyId)) return undefined;
    const stored = map.get(keyId) ?? null;
    return { bytes: stored === null ? null : toScriptBaseBuffer(stored) };
  };
  const readScriptBasePayload = (keyId: string): ArrayBuffer | null | undefined => {
    const launch = launchContextRef.current;
    if (!launch) return undefined;
    const record = physicPaintStore.getRotoRealKeyRecord(launch.layerId, studioActiveTrackId(), keyId);
    if (!record) return undefined;
    // A reference-only payload on a runtime path is a contract violation: let
    // requirePhysicPaintRotoInlineBytes throw (fail closed) instead of letting
    // unreadable pixels masquerade as a KNOWN-EMPTY base.
    return toScriptBaseBuffer(requirePhysicPaintRotoInlineBytes(record.payload));
  };
  const scriptBaseLookupFor = (
    payloadFor: (keyId: string) => ArrayBuffer | null | undefined,
    // The raster-key edit path already holds the frame's record, so it passes
    // the STROKES-ONLY probe directly instead of re-reading it by key id.
    recordedFor?: (keyId: string) => boolean,
  ): ScriptBaseLookup => {
    const loopClips = (): readonly PhysicPaintRotoLoopClip[] => {
      const launch = launchContextRef.current;
      return launch
        ? physicPaintStore.getRotoPhysicalLoopClips(launch.layerId, studioActiveTrackId())
        : PHYSIC_PAINT_ROTO_LOOP_CLIPS_EMPTY;
    };
    return {
      persistedDurableBase: (keyId) => {
        // 261030-np9: a key of a "Save script on each key" rail carries the
        // WHOLE picture in its script, so its durable base is KNOWN EMPTY. Its
        // baked source payload must never become the base — replaying the
        // script over its own baked pixels doubled every stroke.
        if (loopClips().some((clip) => clip.keyScriptEdits === true && clip.sourceKeyIds.includes(keyId))) {
          return { bytes: null };
        }
        if (aquarelleRecoveredBaseKeyIdsRef.current.has(keyId)) return undefined;
        return readScriptBaseEntry(keyId);
      },
      sessionDurableBase: (keyId) => (
        aquarelleRecoveredBaseKeyIdsRef.current.has(keyId) ? readScriptBaseEntry(keyId) : undefined
      ),
      hasRecordedStrokes: recordedFor ?? ((keyId) => {
        const launch = launchContextRef.current;
        if (!launch) return true;
        const record = physicPaintStore.getRotoRealKeyRecord(launch.layerId, studioActiveTrackId(), keyId);
        // A key with no record cannot own a script — this is a newly appended
        // stack key, whose absent payload proves a known-empty base.
        return record === null ? false : hasAquarelleScriptForFrame(record.appFrame);
      }),
      currentPayload: payloadFor,
      isRevealKey: (keyId) => loopClips().some(
        (clip) => clip.railKind === 'reveal' && clip.sourceKeyIds.includes(keyId),
      ),
    };
  };
  // A FRESH pin (authority `persistPin`) is the durable base recorded at the
  // key's first scripted stroke: it persists with the snapshot and is never
  // marked recovered. Recovered bases stay session-only.
  const pinScriptBase = (
    keyId: string,
    resolution: Extract<ScriptBaseResolution, { ok: true }>,
    event: { readonly appFrame: number; readonly source: string },
  ): void => {
    if (!resolution.persistPin) return;
    const bytes = resolution.kind === 'bytes' ? new Uint8Array(resolution.bytes.slice(0)) : null;
    aquarelleDurableBaseByKeyRef.current.set(keyId, bytes);
    aquarelleRecoveredBaseKeyIdsRef.current.delete(keyId);
    recordAquarelleRenderSplitEvent('durable-base-record', {
      appFrame: event.appFrame,
      keyId,
      recorded: true,
      source: event.source,
    }, bytes ? { baseInk: bytes } : undefined);
    studioScriptSnapshot.markDirty();
  };

  prepareRotoScriptTargetRef.current = async (source) => {
    const launch = launchContextRef.current;
    if (
      !launch
      || source.layerId !== launch.layerId
      || source.appFrame !== launch.startFrame
    ) return null;
    // 261028-k03e: Apply/Copy shares the script publish gate with the timeline
    // edits, so a reopened/legacy key must recover its pre-script base here
    // too — otherwise Apply fails closed on the very same frames Move fixed.
    await ensureAquarelleDurableBaseRef.current(source.appFrame);

    // The ONE base decision. The resolution key is the SOURCE key for a source
    // occurrence or a frame override — never the occurrence/override composite,
    // which is unreachable by construction. `ok: false` leaves the base
    // UNDEFINED so the publish fails closed with zero writes.
    const baseFor = (resolutionKeyId: string): {
      readonly durableBaseKind: 'pixels' | 'reveal';
      readonly durableBaseBytes?: Uint8Array | null;
    } => {
      const resolution = resolveScriptBase(resolutionKeyId, scriptBaseLookupFor(readScriptBasePayload));
      if (!resolution.ok) return { durableBaseKind: 'pixels' };
      if (resolution.kind === 'reveal') return { durableBaseKind: 'reveal' };
      pinScriptBase(resolutionKeyId, resolution, { appFrame: source.appFrame, source: 'prepare-target-key' });
      return {
        durableBaseKind: 'pixels',
        durableBaseBytes: resolution.kind === 'bytes' ? new Uint8Array(resolution.bytes) : null,
      };
    };

    if (source.selectionKind === 'real-key') {
      if (!source.keyId) return null;
      const record = physicPaintStore.getRotoRealKeyRecord(launch.layerId, studioActiveTrackId(), source.keyId);
      if (!record) return null;
      // 261026 axis 1 (watercolor-loop-render-split): projection cells are built
      // only from realKeyRecords and group overrides live in
      // groupOverrideRecords, so getSource().keyId stays the underlying SOURCE
      // key on a group occurrence. Map the instance frame through the lifecycle
      // classifier: an override publishes to ITS key, a source occurrence
      // publishes to the sourceKeyId the route creates a new override from.
      // Generated occurrences and gaps fail closed. Never publish a record's
      // own appFrame — an override record carries the phase frame, so the old
      // equality check refused every repeat instance.
      const document = physicPaintStore.getRotoPhysicalDocument(launch.layerId, studioActiveTrackId());
      if (!document) return null;
      const target = classifyPhysicPaintRotoGroupFrameTarget({ document, appFrame: source.appFrame });
      if (target.kind === 'ordinary-key') {
        if (target.keyId !== source.keyId) return null;
        return {
          keyId: target.keyId,
          appFrame: source.appFrame,
          sourceKeyId: target.keyId,
          ...baseFor(target.keyId),
        };
      }
      if (target.kind === 'source-occurrence') {
        if (target.sourceKeyId !== source.keyId) return null;
        return {
          keyId: target.sourceKeyId,
          appFrame: source.appFrame,
          sourceKeyId: target.sourceKeyId,
          ...baseFor(target.sourceKeyId),
        };
      }
      if (target.kind === 'override') {
        const sourceKeyId = resolvePhysicPaintRotoGroupSourceKeyIdAtOffset(document, target.groupId, target.cycleOffset);
        if (sourceKeyId === null || sourceKeyId !== source.keyId) return null;
        return {
          keyId: target.keyId,
          appFrame: source.appFrame,
          sourceKeyId,
          ...baseFor(sourceKeyId),
        };
      }
      return null;
    }
    if (source.keyId !== null) return null;

    // Empty AND generated/interpolated cells promote through the same seam.
    // The displayed interpolated pixels are never accepted as key content.
    const promotion = await promoteRotoPaintTargetRef.current({
      appFrame: source.appFrame,
      selectionKind: source.selectionKind,
      source: 'auto-key-paint',
    });
    if (!promotion.ok) return null;
    // The promotion recorded what the new key was seeded with (cloned previous
    // paint, or null for a blank key) — the first script bake must multiply
    // over the SAME base the first capture uses.
    return {
      keyId: promotion.keyId,
      appFrame: promotion.appFrame,
      ...baseFor(promotion.keyId),
    };
  };

  // JQ0 (261022-jq0): map the three existing rail-selection authorities to the
  // ONE contiguous playback RANGE consumed at Play press. The active rail set
  // wins; otherwise the single Key Rail plus EVERY selected loop id (the shared
  // dynamic-scope classifier is NOT used here — it drops multi-loop
  // selections). Range only: no per-frame hiding, no attribution, and the
  // global Solo arm (a composite-path track focus) is never read.
  const resolveRotoSelectionPlaybackWindow = useCallback((): RotoSelectionPlaybackWindow | null => {
    const members: RailSetIdentity[] = [];
    if (effectiveRailSetSelection !== null) {
      members.push(...effectiveRailSetSelection.members);
    } else {
      if (effectiveSelectedRotoKeyRail !== null) {
        members.push({ kind: 'key-rail', firstKeyId: effectiveSelectedRotoKeyRail.firstKeyId });
      }
      for (const loopId of effectiveSelectedLoopClipIds) {
        members.push({ kind: 'loop', loopId });
      }
    }
    if (members.length === 0) return null;
    const layerId = launchContext?.layerId;
    if (layerId === undefined) return null;
    const capacity = physicPaintStore.getRotoPhysicalCompositeEndFrame(layerId);
    if (capacity === null || !Number.isInteger(capacity) || capacity <= 0) return null;
    return deriveRotoSelectionPlaybackWindow({
      members,
      keyRailSegments,
      loopRanges: loopResolutionContext?.ranges ?? [],
      capacity,
    });
  }, [
    effectiveRailSetSelection,
    effectiveSelectedLoopClipIds,
    effectiveSelectedRotoKeyRail,
    keyRailSegments,
    launchContext?.layerId,
    loopResolutionContext,
  ]);

  // RARE BLANK-AFTER-PLAY guard (user report 2026-10-19): one playback session
  // ended with every key surface blank until a full Studio close/reopen.
  // Playback itself only reads; the stop transition is the single place the
  // editing surfaces take back over. Bump the paint clock so every paint
  // subscriber redraws when it lands.
  const handleRotoPlaybackPlaying = useCallback((playing: boolean) => {
    setIsPlaying(playing);
    if (playing) return;
    physicPaintVersion.value++;
  }, []);

  // 61-24 (G-15) + quick 261124-0l5: ONE record seam. `recordAquarelleEventsOnFrame(`
  // holds the Studio's only copyAquarelleScriptToFrame call; Duplicate, +Key
  // and the Apply-paste all delegate to it. Every record is RECORD-ONLY:
  // Duplicate/+Key copy bytes that already equal base∘script
  // (`ensureAquarelleDurableBase` inverts them on the next durable edit), and
  // the paste bakes the timeline it just recorded — never the clipboard.
  const recordAquarelleEventsOnFrame = (
    events: readonly AquarellePayloadEvent[],
    destinationFrame: number,
    destinationKeyId?: string,
  ): number => {
    const launch = launchContextRef.current;
    if (!launch) return 0;
    // Fresh ids through the SAME allocation the live stroke-end path
    // uses (allocateStrokeMutation + recordAquarelleStroke): the copy is
    // what Move / Delete / stack-step edit, never the source. The ledger
    // emits each completion synchronously.
    return copyAquarelleScriptToFrame({
      events,
      destinationFrame,
      allocateMutationId: (stroke) => paintMutationLedger.allocateStrokeMutation({
        primary: aquarelleStrokeToPaintStroke(stroke, { width: canvasWidth, height: canvasHeight }),
      }),
      // 261027: the copy belongs to the DESTINATION key, never to
      // the frame number it happens to occupy. A paste pins the key
      // it targeted; Duplicate/+Key resolve the frame's real key.
      record: (mutationId, stroke) => {
        recordAquarelleStroke(
          mutationId,
          stroke,
          destinationKeyId ?? resolveStudioScriptKeyIdForFrame(
            studioScriptSnapshotIdentityRef.current,
            destinationFrame,
          ),
        );
      },
    });
  };

  // The Duplicate / +Key wrapper: guard, then delegate — behavior unchanged.
  const recordAquarelleScriptCopyForFrames = async (sourceFrame: number, destinationFrame: number): Promise<boolean> => {
    const recorded = recordAquarelleEventsOnFrame(getAquarelleEventsForFrame(sourceFrame), destinationFrame);
    return recorded > 0;
  };

  // quick 261124-0l5: the paste implementation. Record FIRST — soft-delete the
  // destination's existing strokes, then record the clipboard under fresh ids
  // anchored to the destination key — and bake SECOND: the bake reads the
  // recorded timeline, so the first paint equals every later replay. ONE
  // `aquarelle-script` ledger edit is minted only when the bake succeeds; a
  // failed bake restores the pre-paste script and writes no entry.
  recordAquarelleScriptPasteRef.current = (input) => {
    const destinationFrame = input.target.appFrame;
    // The destination's live strokes: Dry markers are global sheet actions
    // (D-15) and never part of a frame's script replacement; photo placements
    // carry no mutationId (quick 261217-s2u).
    const existingIds: number[] = [];
    for (const event of getAquarelleEventsForFrame(destinationFrame)) {
      if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;
      const mutationId = (event.engine as AquarelleStrokePayload).mutationId;
      if (typeof mutationId === 'number' && Number.isFinite(mutationId)) existingIds.push(mutationId);
    }
    const editId = beginAquarelleScriptPasteEdit(() => {
      if (existingIds.length > 0) deleteAquarelleStrokesFromScript(existingIds);
      return recordAquarelleEventsOnFrame(input.events, destinationFrame, input.target.keyId);
    });
    if (editId === null) return null;
    return {
      events: getAquarelleEventsForFrame(destinationFrame),
      commit: () => {
        aquarelleScriptEditRecorderRef.current?.(editId);
        applyFrameModuleState(destinationFrame);
      },
      rollback: () => {
        rollbackAquarelleScriptPasteEdit(editId);
      },
    };
  };

  const rotoNavigation = useRotoNavigationCoordinator<RenderedFramePayload>({
    workflowMode,
    beforeNavigation: rotoScript.prepareNavigation,
    afterNavigation: rotoScript.completeNavigation,
    // 52.1-04 (D-10): neighbor prewarm on playhead advance — decode N+1, N+2,
    // N-1 into the single 512 MB LRU so scrub cold-misses are covered (D-03).
    prefetchNeighbors: (appFrame) => {
      if (!launchContext) return;
      const prefetchStartedAtMs = performance.now();
      prefetchNeighborFrames(launchContext.layerId, appFrame);
      recordPhysicsPaintPerformance({ stage: 'nav.prefetchNeighbors', category: 'sync-cpu', durationMs: performance.now() - prefetchStartedAtMs, timestamp: performance.now(), sourceFrame: appFrame });
    },
    keyUtilities: {
      currentFrame,
      currentKeyId: currentPhysicalCell.kind === 'real' ? currentPhysicalCell.keyId : null,
      physicalKeyUtilities: rotoTimelineActions.physicalKeyUtilities,
      getSelectedKeyIds: () => selectedKeyIds.value,
      getRotoKeyRecords: () => launchContext ? physicPaintStore.getRotoRealKeyRecords(launchContext.layerId, studioActiveTrackId()) : [],
      canvasSize: { width: canvasWidth, height: canvasHeight },
      realKeyFrames: rotoKeyRecords.flatMap((record): PhysicPaintRotoCacheFrame[] => {
        // debug studio-reopen-empty-boot: render-body twin of the launch seed.
        // A reference-only record (its bytes unresolvable at the launch door,
        // reported loudly there) is missing content — skipped here, never a
        // mid-render assertion that would crash the Studio.
        const bytes = record.payload.bytes;
        if (bytes === undefined) return [];
        return [{ ...record.payload, bytes, source: 'real-key' }];
      }),
      cachedRotoFrames: latestRotoFramesRef.current,
      dirtyFrames: dirtyRotoFramesRef.current,
      applyStatus,
      flushInFlight: false,
      buildBlankRotoFrame: async (frame): Promise<PhysicPaintRotoCacheFrame> => ({ ...(await buildBlankRotoFrame(canvasWidth, canvasHeight, frame)), source: 'real-key' }),
      setDirtyFrames: (frames) => { dirtyRotoFramesRef.current = frames; },
      syncPendingRotoFrames,
      showCachedReference: (frame) => setCachedRotoReferenceUrl(getFrameBlobUrl(frame.bytes) || null),
      clearGeneratedFrame: (frame) => { if (launchContext) physicPaintStore.removeFrameRange(launchContext.layerId, studioActiveTrackId(), frame, 1); },
      clearDeletedFrame: (frame) => { if (launchContext) physicPaintStore.removeRealRotoKeyFrame(launchContext.layerId, studioActiveTrackId(), frame); },
      setApplyMessage,
      setApplyStatus,
      setLastError,
      // 61-24 (G-15): +Key records the previous real key's script (vector path
      // included) onto the key it just created — the same record-only seam
      // Duplicate uses, so a cloned key is re-editable instead of paint-only.
      copyScriptToNewKey: ({ sourceAppFrame, destinationAppFrame }) => recordAquarelleScriptCopyForFrames(sourceAppFrame, destinationAppFrame),
      // Quick 261023-bxm: Duplicate settles the SOURCE key's displayed paint
      // before cloning when the record carries no inline bytes. The display
      // authority is the same cached-first lookup the canvas renders from
      // (dirty preview for a real-key frame, else the accepted render source);
      // only non-empty bytes qualify, and the keyId guard lives in the pure
      // resolver so paint belonging to another key can never be published.
      resolveDisplayedKeyPaint: (appFrame) => {
        const displayed = findCachedRotoDisplayFrame(appFrame);
        if (!displayed || !(displayed.bytes instanceof Uint8Array) || displayed.bytes.byteLength === 0) return null;
        const displayedKeyId = (displayed as { keyId?: string }).keyId;
        return {
          ...(displayedKeyId !== undefined ? { keyId: displayedKeyId } : {}),
          bytes: displayed.bytes,
          ...(displayed.width !== undefined ? { width: displayed.width } : {}),
          ...(displayed.height !== undefined ? { height: displayed.height } : {}),
        };
      },
      // The aquarelle Apply publish seam, verbatim: an explicit expectedKeyId
      // makes this a pixel settlement on the source key, not a history
      // command. A rejected settlement simply leaves the record unsettled and
      // the duplicate fails closed after the re-read.
      bakeRotoKeyPaint: async ({ keyId, appFrame, bytes, width, height }) => {
        if (!launchContext) return false;
        return rotoPersistence.upsertCachedFrame(
          { frameIndex: 0, appFrame, bytes, width, height },
          false,
          undefined,
          undefined,
          launchContext.layerId,
          undefined,
          launchContext.operationId,
          buildRotoBackgroundMetadata(settings),
          keyId,
        );
      },
      // Quick 261023-cxc: the script-aware Duplicate. Only a REAL source key
      // whose next cell is EMPTY and inside capacity is eligible — the script
      // then paints the BLANK key promoteRotoPaintTargetRef creates, so no
      // raster clone is ever involved and Move/Select can edit the duplicate.
      // Everything else returns `fallback` and the hook runs the unchanged
      // 261023-bxm settle-then-clone in the same click.
      duplicateWithScript: async ({ sourceKeyId, sourceAppFrame }) => {
        const outcome = await runRotoDuplicateWithScript(
          { sourceKeyId, sourceAppFrame },
          {
            getSource: () => {
              const source = rotoScript.source.peek();
              return source.selectionKind === 'real-key' && source.keyId !== null
                ? { keyId: source.keyId, appFrame: source.appFrame }
                : null;
            },
            getDestination: (destinationFrame) => {
              const launch = launchContextRef.current;
              if (!launch) return 'out-of-capacity';
              const kind = physicPaintStore
                .getRotoPhysicalProjection(launch.layerId, studioActiveTrackId())
                ?.cells[destinationFrame]?.kind;
              return kind === 'real' || kind === 'generated' || kind === 'empty'
                ? kind
                : 'out-of-capacity';
            },
            getCapacity: () => {
              const launch = launchContextRef.current;
              return launch ? physicPaintStore.getRotoPhysicalCapacity(launch.layerId, studioActiveTrackId()) : 0;
            },
            getAquarelleStrokeEventCount: (appFrame) => {
              let count = 0;
              for (const event of getAquarelleEventsForFrame(appFrame)) {
                if (!isAquarelleDryEvent(event) && !isAquarellePhotoEvent(event)) count += 1;
              }
              return count;
            },
            getAquarelleEvents: (appFrame) => getAquarelleEventsForFrame(appFrame),
            navigateTo: (frame) => requestDuplicateNavigationRef.current(frame),
            waitForSourceFrame: (frame) => waitForRotoDuplicateSourceFrame(rotoScript.source, {
              originFrame: sourceAppFrame,
              targetFrame: frame,
            }),
            applyAquarelleEvents: (events) => rotoScript.applyAquarelleTimeline(events),
            recordAquarelleScriptCopy: recordAquarelleScriptCopyForFrames,
          },
        );
        if (outcome.outcome === 'aborted') {
          setApplyStatus('error');
          setApplyMessage(outcome.message);
          setLastError(outcome.message);
        }
        return outcome.outcome;
      },
    },
    playback: {
      initialSettings: initialRotoPlaybackSettings,
      // 48-06 (UAT-D): the playback range is the COMPOSITE's content extent —
      // the max end across every Paint track, never the launch track's alone
      // (a sibling track's longer rail must play in full).
      getEndFrame: () => launchContext ? physicPaintStore.getRotoPhysicalCompositeEndFrame(launchContext.layerId) : null,
      getFrame: findCachedRotoDisplayFrame,
      // D-01 (260902-cfa amendment): Play re-anchors at the shared
      // application-frame cursor — an idle seek to frame N resumes there, never
      // the range start.
      getCurrentAppFrame: () => currentFrame,
      // JQ0 (261022-jq0): the rail-selection RANGE only — resolved lazily at
      // Play press. The global Solo stays a composite-path track focus and is
      // never read here; with no rail selection (or a failed-closed
      // derivation) this returns null and Play keeps the play-from-cursor law
      // over the full composite range.
      getPlaybackWindow: () => resolveRotoSelectionPlaybackWindow(),
      onStart: (frameCount) => { rotoPlaybackFrameCount.value = frameCount; },
      onFrame: (frameIndex) => {
        rotoPlaybackFrameIndex.value = frameIndex;
      },
      setIsPlaying: handleRotoPlaybackPlaying,
    },
  });
  // Quick 261023-cxc: late-bind the Duplicate navigation port (the literal
  // above is an argument to the call, so it cannot reference the return).
  requestDuplicateNavigationRef.current = rotoNavigation.requestNavigation;
  const rotoKeyUtilities = rotoNavigation.keyUtilities;
  const rotoSession = rotoKeyUtilities.session;
  const addRotoKey = rotoKeyUtilities.addKey;
  // 43.6-08 (quick 260820-bjw): the rail-set clipboard slot lives in the
  // session clipboard union (one-slot contract). Wire the timeline-actions
  // clipboard ports to the session slot once the utilities exist; a null write
  // clears the slot without publishing (the actions hook only writes real
  // payloads, null is defensive).
  railSetClipboardReadRef.current = () => {
    const copied = rotoSession.copiedKey.value;
    return isRotoSessionCopiedRailSet(copied) ? copied.payload : null;
  };
  railSetClipboardWriteRef.current = (payload) => {
    if (payload === null) {
      rotoSession.copiedKey.value = null;
      return;
    }
    rotoKeyUtilities.copyRailSet(payload);
  };
  // Routing wrappers (43.6-08): an active rail-set scope (multi-rail set OR a
  // single rail as a set of one) routes Copy/Duplicate to the set actions;
  // Paste routes on the clipboard variant (a copied rail set pastes as a set
  // even after the set collapses). Without a rail scope / rail clipboard the
  // single-key and key-group paths stay byte-identical.
  // Quick 261124-gfy: the Raster|Script session mode gates all four wrappers —
  // the strip buttons and Cmd+C/X/V share them. Raster is today's behavior
  // byte-for-byte; Script delegates to the shipped Living Script seams with no
  // silent raster fallback. handleCopyScript was declared after these wrappers
  // and is hoisted here unchanged (one declaration, no wrapper).
  const handleRotoClipboardModeChange = useCallback((mode: 'raster' | 'script') => {
    if (rotoClipboardMode.peek() === mode) return;
    rotoClipboardMode.value = mode;
  }, [rotoClipboardMode]);
  const handleCopyScript = useCallback(() => {
    void rotoScript.copyScript().then((success) => {
      if (success) setLastError(null);
      else {
        const message = rotoScript.error.peek()?.message;
        if (message) setLastError(message);
      }
    });
  }, [rotoScript, setLastError]);
  const duplicateRotoKey = useCallback(() => {
    if (hasEffectiveRailSetScope) {
      void rotoPhysicalActions.duplicateRailSet();
      return;
    }
    // Raster skips the script-aware port entirely; Script keeps the shipped
    // 261023-cxc port and its raster fallback.
    rotoKeyUtilities.duplicateKey({ scriptAware: rotoClipboardMode.peek() === 'script' });
  }, [hasEffectiveRailSetScope, rotoPhysicalActions, rotoKeyUtilities, rotoClipboardMode]);
  const copyRotoFrame = useCallback(() => {
    if (hasEffectiveRailSetScope) {
      const copiedMembers = effectiveRailSetMembers;
      void rotoPhysicalActions.copyRailSet().then((ok) => {
        if (!ok) return;
        // UAT-3: persist the Copy operation result (survives the set's own
        // active-selection projection until the next gesture/operation).
        const copiedResult = buildRotoRailSetOperationResult(
          'Copied',
          resolveSetOperationIntervals(copiedMembers, keyRailSegments, loopResolutionContext?.ranges ?? []),
        );
        if (copiedResult !== null) publishOperationResult(copiedResult);
      });
      return;
    }
    if (rotoClipboardMode.peek() === 'script') {
      // Script mode never falls back to the raster clipboard: a 2+ key
      // selection and an unavailable frame each publish an explicit refusal
      // (the shipped Copy Script messages, verbatim).
      if (selectedKeyIds.peek().length >= 2) {
        setApplyMessage(ROTO_SCRIPT_COPY_MULTI_KEY_REFUSAL);
        return;
      }
      const availability = rotoScript.availability.peek();
      if (!availability.canCopy) {
        setApplyMessage(availability.copyDisabledReason ?? 'Copying the key script is unavailable.');
        return;
      }
      handleCopyScript();
      return;
    }
    rotoKeyUtilities.copyKey();
  }, [hasEffectiveRailSetScope, rotoPhysicalActions, rotoKeyUtilities, effectiveRailSetMembers, keyRailSegments, loopResolutionContext, publishOperationResult, rotoClipboardMode, selectedKeyIds, rotoScript, handleCopyScript, setApplyMessage]);
  // Cut (quick 260731-9l0): enabled only when BOTH copy and delete
  // availability hold; the delete half is re-checked here so the keyboard
  // entry point enforces the same rule as the strip button.
  const cutRotoFrame = useCallback(() => {
    // Quick 261124-gfy: Script-mode Cut copies the current key's script,
    // deletes the key, and restores the previous script clipboard when the
    // delete fails — the ONE new flow behind the toggle.
    if (rotoClipboardMode.peek() === 'script') {
      void (async () => {
        try {
          const result = await runRotoCutWithScript({
            getSelectedKeyCount: () => selectedKeyIds.peek().length,
            canCopy: () => rotoScript.availability.peek().canCopy,
            copyDisabledReason: () => rotoScript.availability.peek().copyDisabledReason,
            copyErrorMessage: () => rotoScript.error.peek()?.message ?? null,
            snapshotScriptClipboard: () => rotoScript.clipboard.peek(),
            copyScript: () => rotoScript.copyScript(),
            canDelete: () => rotoPhysicalActions.canDeleteFrame.peek(),
            deleteDisabledReason: () => rotoPhysicalActions.deleteDisabledReason.peek(),
            deleteKey: () => rotoPhysicalActions.deleteRotoFrame(),
            restoreScriptClipboard: (snapshot) => {
              rotoScript.clipboard.value = snapshot;
            },
          });
          if (result.outcome === 'refused' || result.outcome === 'restored') {
            setApplyMessage(result.message);
          } else if (result.outcome === 'aborted') {
            setApplyStatus('error');
            setApplyMessage(result.message);
            setLastError(result.detail ?? result.message);
          }
        } catch (error) {
          const detail = error instanceof Error ? error.message : String(error);
          setApplyStatus('error');
          setApplyMessage('Could not cut the Roto key.');
          setLastError(detail);
        }
      })();
      return;
    }
    if (!rotoPhysicalActions.canDeleteFrame.value) {
      setApplyMessage(rotoPhysicalActions.deleteDisabledReason.value ?? 'Deleting the selected Roto keys is unavailable.');
      return;
    }
    rotoKeyUtilities.cutKey(rotoPhysicalActions.deleteRotoFrame);
  }, [rotoClipboardMode, selectedKeyIds, rotoScript, rotoPhysicalActions, rotoKeyUtilities, setApplyMessage, setApplyStatus, setLastError]);
  const pasteRotoFrame = useCallback(() => {
    const copied = rotoSession.copiedKey.value;
    if (isRotoSessionCopiedRailSet(copied)) {
      void rotoPhysicalActions.pasteRailSet();
      return;
    }
    if (rotoClipboardMode.peek() === 'script') {
      // Paste applies the copied script at the current key (0l5
      // record-first/bake-second via handleApplyScript); unavailable states
      // surface the shipped Apply Script message verbatim — never a raster
      // fallback.
      const availability = rotoScript.availability.peek();
      if (!availability.canApply || !rotoScript.hasCopiedScript.peek()) {
        setApplyMessage(availability.applyDisabledReason ?? 'Applying the copied script is unavailable.');
        return;
      }
      handleApplyScript();
      return;
    }
    rotoKeyUtilities.pasteKey();
  }, [rotoSession, rotoPhysicalActions, rotoKeyUtilities, rotoClipboardMode, rotoScript, handleApplyScript, setApplyMessage]);
  const rotoCachedPlayback = rotoNavigation.playback;
  const rotoPlaybackSettingsController = useRotoPlaybackSettingsController({
    initialContext: launchContext ? { context: launchContext, settings: initialRotoPlaybackSettings } : null,
    send: async (payload) => {
      const mode = bridgeModeRef.current === 'Unavailable'
        ? await detectPhysicsPaintBridgeMode()
        : bridgeModeRef.current;
      await sendPhysicPaintApplyPayload(payload, mode);
    },
    applyLocalSettings: rotoCachedPlayback.replaceSettings,
    setError: (message) => {
      setLastError(message);
      if (message) setApplyMessage(message);
    },
  });
  playbackSettingsRouteRef.current = {
    consumeBridgeApplyResult: rotoPlaybackSettingsController.handleApplyResult,
  };
  const setRotoPlaybackLoop = useCallback((loop: boolean) => {
    rotoCachedPlayback.setLoop(loop);
    rotoPlaybackSettingsController.enqueue(rotoCachedPlayback.getSettings());
  }, [rotoCachedPlayback, rotoPlaybackSettingsController]);
  const setRotoPlaybackFps = useCallback((fps: number) => {
    rotoCachedPlayback.updateFps(fps);
    rotoPlaybackSettingsController.enqueue(rotoCachedPlayback.getSettings());
  }, [rotoCachedPlayback, rotoPlaybackSettingsController]);
  // 52.1 (background sync on close): the documentSync push is idle-gated, so a
  // non-stroke change (e.g. a background select) can be pending when the window
  // closes. The close flush used to gate on strokes/pixels/playback only — a
  // bare document change was dropped and the main window kept the old document.
  // These refs are assigned after documentSyncDirty/pushLiveProjection are built.
  const pendingDocumentSyncRef = useRef<() => boolean>(() => false);
  // 52.2-15 (D-16, sensitivity-map rows 2 and 4): ONE flush pipeline owns both
  // Studio flush paths. The requested-flush listener and the close block hand
  // it their existing step sequences, so a close landing while a requested
  // flush is in flight JOINS that drain instead of starting a second sequence
  // and pushing the document twice (T-52.2-54). The queue port dereferences the
  // live coordinator through a ref — the hook's closures are rebuilt per render.
  const rotoPersistenceRef = useRef(rotoPersistence);
  rotoPersistenceRef.current = rotoPersistence;
  const flushPipelineRef = useRef<FlushPipeline | null>(null);
  if (flushPipelineRef.current === null) {
    flushPipelineRef.current = createFlushPipeline({
      queue: {
        drain: () => rotoPersistenceRef.current.drainLivePixelQueue(),
        interrupt: () => rotoPersistenceRef.current.interruptLivePixels(),
      },
    });
  }
  const flushPipeline = flushPipelineRef.current;
  // CR-03: one close-time refusal per LATCH EPISODE, so a latched binding
  // cannot be dismissed in silence but also cannot trap the user in an
  // unclosable window. A rebind starts a new episode and must refuse again —
  // a per-window acknowledgement closed a later refused track silently.
  const closeWithheldAcknowledgedEpisodeRef = useRef(-1);
  // The pipeline never rejects (a failed drain is an outcome), so the shared
  // runner rethrows for the callers whose contract is a rejection: the facade's
  // fail-closed catch and the close hook's error path both depend on it.
  const runStudioFlush = async (steps: ReadonlyArray<FlushStep>): Promise<void> => {
    const outcome = await flushPipeline.flush({ steps });
    if (outcome.status === 'flushed') return;
    throw outcome.error ?? new Error(`Physics Paint flush did not complete (${outcome.status})`);
  };
  usePhysicsPaintCloseFlush(
    // ALWAYS flush in Roto. The aquarelle sheet's paint is invisible to the
    // engine-1 stroke counter and the live-pixel queue until it is captured; a
    // gate that misses it closes the window with the pixels never enqueued (the
    // blank key persisted). A no-op flush is cheap; a skipped one loses paint.
    // quick-261023-l35: a dirty script snapshot must also keep the window open
    // long enough to save — otherwise a close that has no pixel work destroys
    // the realm with the script never written.
    () => workflowMode === 'roto'
      || studioScriptSnapshot.isDirty()
      || studioScriptSnapshot.hasWithheldContent(),
    async () => {
      // The steps and their order are unchanged; the pipeline owns the drain
      // they run inside and the outcome-to-rejection translation. Per-step
      // gates replace the old whole-chain `return`, so a dirty non-roto
      // session still reaches the snapshot save.
      await runStudioFlush([
        // 261101-o2m (T-261101-o2m-09): the Studio WINDOW close is a REFUSAL,
        // never a sixth recompute — D-04's five exits stand. A dirty Draft
        // would otherwise capture the frozen sheet into the frame cache, push
        // the document, write the post-Draft script and then destroy the realm,
        // whose transport clears the gate and lets the deferred autosave persist
        // the same mismatched pair. A throwing step resolves the drain `failed`
        // with no later step run, `runStudioFlush` rethrows and this hook's
        // catch skips `destroy()` — the window stays open with the work intact
        // until the user turns Draft off (a settle).
        () => {
          if (draftPixelsDirty.peek()) throw new Error('Draft recompute pending — turn Draft off before closing the Studio.');
        },
        // CR-01/CR-03: a latched binding holds script the paused save will never
        // write, so the close must not destroy the realm silently — the notice
        // is re-reported at the moment it matters and the window stays open.
        // One refusal per latch episode: the SAME episode's second close is the
        // user's explicit choice, but a rebind starts a fresh episode and must
        // refuse again rather than close that track with its script unsaved.
        () => {
          if (!studioScriptSnapshot.hasWithheldContent()) return;
          const episode = studioScriptSnapshot.withheldEpisode();
          if (!admitsWithheldClose(closeWithheldAcknowledgedEpisodeRef.current, episode)) return;
          closeWithheldAcknowledgedEpisodeRef.current = episode;
          studioScriptSnapshot.reportSaveWithheld();
          throw new Error("Studio script saving is paused for this track — closing again will discard the unsaved script. Clear this track's script to resume saving.");
        },
        () => {
          if (workflowMode !== 'roto') return;
          // 261027-klx: watercolor finalizes a stroke synchronously at stroke
          // end, so the ledger port's drain is the injected no-op — kept as
          // the ordering seam before the capture.
          rotoMutationPort.flushPendingStrokeFinalizations?.();
        },
        () => {
          if (workflowMode !== 'roto') return;
          // The close path had no aquarelle capture at all: closing while the
          // sheet was wet destroyed the engine with the paint never enqueued,
          // so the durable key stayed the blank payload.
          return flushAquarellePixels(currentFrame);
        },
        () => rotoPlaybackSettingsController.flush(),
        () => flushDocumentSyncRef.current(),
        // quick-261023-l35 (T-261023-l35-05): the script snapshot save runs
        // LAST and is time-bounded — a hung disk write can never hold the
        // window open. Task 3: flushNow() clears the debounce timer, waits out
        // the in-flight write and then writes once if still dirty; it never
        // rejects, and this race is the second belt.
        () => Promise.race([
          studioScriptSnapshot.flushNow(),
          new Promise<void>((resolve) => {
            window.setTimeout(resolve, STUDIO_SCRIPT_SNAPSHOT_CLOSE_BUDGET_MS);
          }),
        ]),
      ]);
    },
    // 41-05 (D-08): audio engine release runs unconditionally on close,
    // before the hasPending gate — closing the window always stops and
    // releases monitoring, even with nothing to flush.
    () => efxPaintAudioMonitor.release(),
  );
  // 41-05 (D-08): release the audio engine on Studio unmount as well — the
  // close-requested hook above covers the window-close path; this covers
  // unmount. Double-firing is absorbed by release() idempotency.
  useEffect(() => () => { efxPaintAudioMonitor.release(); }, []);
  // Header Close intent routes through getCurrentWindow().close() so the
  // onCloseRequested flush above always runs (T-36.15-06); the browser bridge
  // falls back to window.close() when the Tauri window API is unavailable.
  const handleWorkflowClose = useCallback(() => {
    void import('@tauri-apps/api/window')
      .then(({ getCurrentWindow }) => getCurrentWindow().close())
      .catch(() => { window.close(); });
  }, []);
  // 261031-qps (Quick B): the ONE reveal-render seam. Any script whose target is
  // reveal-owned — creation Apply/paste publish, and the Run Script tail — must
  // render through the placed photo reference with the render-only store port,
  // never bake a plain-paper wash. The port walks the span frame-aligned and
  // fails closed (`missing reference source`) before a pixel is rendered, so a
  // reveal key can never receive paper bytes. It writes nothing: the caller
  // owns the single atomic commit.
  async function renderRevealTail(input: {
    readonly events: readonly AquarellePayloadEvent[];
    readonly canonicalStart: number;
    readonly frameCount: number;
    readonly motion: Readonly<{ deformation: number; position: number; rotation?: number; scale?: number }>;
    readonly mode: 'progressive' | 'static';
    readonly colorize: boolean;
    readonly colorizeMix: number;
    readonly photoWiggle: boolean;
    readonly paintSeedVariation: boolean;
    readonly signal: AbortSignal;
    readonly onProgress?: (completed: number, total: number) => void;
  }): Promise<
    | { ok: true; frames: readonly { appFrame: number; frameIndex: number; bytes: Uint8Array; width?: number; height?: number }[]; anchors: readonly AquarelleStrokeFrameAnchor[] }
    | { ok: false; error: string }
  > {
    const launch = launchContextRef.current;
    if (!launch) return { ok: false, error: 'launch-unavailable' };
    const backgroundMetadata = buildRotoBackgroundMetadata(settings);
    const script: RotoPaintScript = {
      provenance: { sessionId: `reveal-tail-${input.canonicalStart}`, layerId: launch.layerId, sourceFrame: input.canonicalStart },
      sourceFrame: input.canonicalStart,
      sourceDisplayFrame: input.canonicalStart,
      sourceRevision: 0,
      brushes: [],
      // dup-hidden-marker-divergence: the reveal tail keeps the FULL script —
      // a hidden stroke holds its recorded slot so the bake's window table
      // never re-times; its deposit is suppressed at the adapter feed seam.
      aquarelleEvents: input.events,
    };
    return renderRevealTailFrames({
      layerId: launch.layerId,
      script,
      frameCount: input.frameCount,
      canonicalStart: input.canonicalStart,
      motion: input.motion,
      mode: input.mode,
      colorize: input.colorize,
      colorizeMix: input.colorizeMix,
      photoWiggle: input.photoWiggle,
      paintSeedVariation: input.paintSeedVariation,
      projectSize: {
        width: launch.width ?? DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH,
        height: launch.height ?? DEFAULT_PHYSICS_PAINT_CANVAS_HEIGHT,
      },
      aquarellePaper: {
        paperId: backgroundMetadata.background,
        grainStrength: backgroundMetadata.grainStrength,
        grainScale: backgroundMetadata.grainScale ?? 1,
        paperEmboss: backgroundMetadata.paperEmboss ?? 0.3,
      },
      signal: input.signal,
      onProgress: input.onProgress,
    });
  }
  /** The reveal rail whose source cycle owns `keyId` (null when it is not reveal-owned). */
  function revealClipForKey(keyId: string): PhysicPaintRotoLoopClip | null {
    const launch = launchContextRef.current;
    if (!launch) return null;
    const clips = physicPaintStore.getRotoPhysicalLoopClips(launch.layerId, studioActiveTrackId());
    return clips.find((clip) => clip.railKind === 'reveal' && clip.sourceKeyIds.includes(keyId)) ?? null;
  }
  // 261031-qps (Quick B): the Keep-script-ON union re-bake, authority-backed.
  // ONE batch for the whole written span: each touched key's durable base is
  // resolved through resolveScriptBase (a flag-on rail resolves KNOWN EMPTY; a
  // pixel-only key with no recorded strokes resolves its CURRENT picture and
  // stages it as the fresh pin). Known-empty publishes the raw union (recorded
  // events + this run); bytes multiply-composite the same union over that base.
  // WR-01: the fresh pins are STAGED (copied from the PRE-RUN picture) here and
  // land only from recordRailKeyScripts after the single commit — a refusal or
  // a pre-commit abort writes nothing. Recovered bases stay session-only. Any
  // refusal aborts the run.
  const bakeStackedRailKey = async (input: {
    readonly keyIds: readonly string[];
    readonly sheets: readonly PhysicPaintRotoStackSheet[];
  }): Promise<
    | { kind: 'baked'; frames: readonly { readonly appFrame: number; readonly bytes: Uint8Array }[] }
    | { kind: 'refused'; reason: string }
  > => {
    const launch = launchContextRef.current;
    if (!launch) return { kind: 'refused', reason: 'launch-unavailable' };
    const stagedPins = pendingStackedScriptBasePinsRef.current;
    // A new bake owns the stage: any pins left by a previously aborted run are
    // discarded here (they were never applied).
    stagedPins.clear();
    const lookup = scriptBaseLookupFor(readScriptBasePayload);
    // Resolve EVERY key before any pin or merge: one refusal stops the run with
    // zero writes (no half-pinned span, no committed frame).
    const planned: Array<{
      readonly keyId: string;
      readonly sheet: PhysicPaintRotoStackSheet;
      readonly resolution: Exclude<Extract<ScriptBaseResolution, { ok: true }>, { kind: 'reveal' }>;
    }> = [];
    for (let index = 0; index < input.sheets.length; index += 1) {
      const sheet = input.sheets[index]!;
      const keyId = input.keyIds[index];
      if (keyId === undefined) continue;
      let resolution: ScriptBaseResolution;
      try {
        resolution = resolveScriptBase(keyId, lookup);
      } catch {
        // A reference-only payload cannot be read on a runtime path: the base
        // is unprovable, so refuse with the authority's own reason (zero writes).
        return { kind: 'refused', reason: SCRIPT_BASE_UNKNOWN_REASON };
      }
      if (!resolution.ok) return { kind: 'refused', reason: resolution.reason };
      // A reveal-owned key's picture is wash × placed reference, never a pixel
      // base — the reveal stacking path owns it (Quick B Task 3).
      if (resolution.kind === 'reveal') return { kind: 'refused', reason: 'reveal-base-unsupported' };
      planned.push({ keyId, sheet, resolution });
    }
    // WR-01: stage the fresh pins — the base bytes are copied from the PRE-RUN
    // picture here, before this run's publication can overwrite the payload —
    // but never write the live map, the recovered markers or the dirty flag.
    // They land only from `recordRailKeyScripts`, after the single commit.
    for (const entry of planned) {
      if (!entry.resolution.persistPin) continue;
      stagedPins.set(entry.keyId, {
        resolution: entry.resolution.kind === 'bytes'
          ? { ok: true, kind: 'bytes', bytes: entry.resolution.bytes.slice(0), persistPin: true }
          : { ok: true, kind: 'known-empty', persistPin: true },
        appFrame: entry.sheet.appFrame,
      });
    }
    // 261031-vbo UAT: merge the RUN's own baked sheet over each key's CURRENT
    // cached picture. The destination's recorded events are never replayed —
    // a motion rail's animation lives in its pixels, not in untransformed
    // strokes — so the animation survives the merge.
    const frames: Array<{ appFrame: number; bytes: Uint8Array }> = [];
    for (const entry of planned) {
      const record = physicPaintStore.getRotoRealKeyRecord(launch.layerId, studioActiveTrackId(), entry.keyId);
      if (!record) {
        // A newly appended tail key has no pre-run picture: the sheet is the
        // complete content.
        frames.push({ appFrame: entry.sheet.appFrame, bytes: entry.sheet.bytes });
        continue;
      }
      let baseBytes: Uint8Array;
      try {
        baseBytes = requirePhysicPaintRotoInlineBytes(record.payload);
      } catch {
        stagedPins.clear();
        return { kind: 'refused', reason: 'durable-base-unknown' };
      }
      const composed = await composeRotoScriptRebakeFrame({
        durableBaseBytes: baseBytes,
        sheetBytes: entry.sheet.bytes,
        appFrame: entry.sheet.appFrame,
        size: { width: canvasWidth, height: canvasHeight },
      });
      if (!composed) {
        stagedPins.clear();
        return { kind: 'refused', reason: 'composite-failed' };
      }
      frames.push({ appFrame: entry.sheet.appFrame, bytes: composed.bytes });
    }
    return { kind: 'baked', frames };
  };
  // 261031-vbo UAT: Keep OFF (and the pixel-only Keep ON fallback) flattens the
  // run's own baked sheet over each touched key's CURRENT payload. A missing
  // record is a newly appended key — its base is blank, so the sheet is the
  // complete content. Never purges, pins or records: the destination's picture
  // and per-key scripts both survive the merge.
  const composeStackedRailKey = async (input: {
    readonly keyId: string;
    readonly appFrame: number;
    readonly sheetBytes: Uint8Array;
  }): Promise<{ kind: 'baked'; bytes: Uint8Array } | { kind: 'refused'; reason: string }> => {
    const launch = launchContextRef.current;
    if (!launch) return { kind: 'refused', reason: 'launch-unavailable' };
    const record = physicPaintStore.getRotoRealKeyRecord(launch.layerId, studioActiveTrackId(), input.keyId);
    if (!record) return { kind: 'baked', bytes: input.sheetBytes };
    let baseBytes: Uint8Array;
    try {
      baseBytes = requirePhysicPaintRotoInlineBytes(record.payload);
    } catch {
      return { kind: 'refused', reason: 'durable-base-unknown' };
    }
    const composed = await composeRotoScriptRebakeFrame({
      durableBaseBytes: baseBytes,
      sheetBytes: input.sheetBytes,
      appFrame: input.appFrame,
      size: { width: canvasWidth, height: canvasHeight },
    });
    return composed === null
      ? { kind: 'refused', reason: 'composite-failed' }
      : { kind: 'baked', bytes: composed.bytes };
  };
  // 261031-qps (Quick B): the reveal stack tail bake. The run's keys are
  // rendered through the placed photo reference — never the raw wash. Fast
  // path: no destination key owns a recorded stroke, so the whole span renders
  // once from the run's script (Reveal creation parity). Slow path: each
  // touched key renders at ONE output frame from its recorded events unioned
  // with this run's slice, so picture equals script and a repeat cannot double.
  // Refuses before the caller's single commit on any render failure.
  const bakeRevealStackTail = async (input: {
    readonly slices: readonly RailKeyScriptResult[];
    readonly frames: readonly number[];
    readonly scriptEvents: readonly AquarellePayloadEvent[];
    readonly mode: 'progressive' | 'static';
    readonly motion: Readonly<{ deformation: number; position: number; rotation?: number; scale?: number }>;
    readonly colorize: boolean;
    readonly colorizeMix: number;
    readonly photoWiggle: boolean;
    readonly paintSeedVariation: boolean;
    readonly signal: AbortSignal;
    readonly onProgress?: (completed: number, total: number) => void;
  }): Promise<
    | {
      kind: 'baked';
      frames: readonly { readonly appFrame: number; readonly frameIndex: number; readonly bytes: Uint8Array; readonly width: number; readonly height: number }[];
      anchors: readonly AquarelleStrokeFrameAnchor[];
    }
    | { kind: 'refused'; reason: string }
  > => {
    // A reveal tail never pins a pixel base: discard any stage a previously
    // aborted union run left behind so this run's append record applies none.
    pendingStackedScriptBasePinsRef.current.clear();
    const frames = input.frames;
    const start = frames[0];
    if (start === undefined) return { kind: 'refused', reason: 'empty-span' };
    const ownsRecordedStrokes = input.slices.some((slice) => hasAquarelleScriptForFrame(slice.frame));
    if (!ownsRecordedStrokes) {
      const rendered = await renderRevealTail({
        events: input.scriptEvents,
        canonicalStart: start,
        frameCount: frames.length,
        motion: input.motion,
        mode: input.mode,
        colorize: input.colorize,
        colorizeMix: input.colorizeMix,
        photoWiggle: input.photoWiggle,
        paintSeedVariation: input.paintSeedVariation,
        signal: input.signal,
        onProgress: input.onProgress,
      });
      if (!rendered.ok) return { kind: 'refused', reason: rendered.error };
      return {
        kind: 'baked',
        frames: rendered.frames.map((frame) => ({
          appFrame: frame.appFrame,
          frameIndex: frame.appFrame - start,
          bytes: frame.bytes,
          width: frame.width ?? canvasWidth,
          height: frame.height ?? canvasHeight,
        })),
        anchors: rendered.anchors,
      };
    }
    const frameSet = new Set(frames);
    const baked: Array<{ appFrame: number; frameIndex: number; bytes: Uint8Array; width: number; height: number }> = [];
    const anchors: AquarelleStrokeFrameAnchor[] = [];
    for (const slice of input.slices) {
      if (!frameSet.has(slice.frame)) continue;
      const rendered = await renderRevealTail({
        events: [
          ...getAquarelleEventsForFrame(slice.frame),
          ...slice.strokes.map((stroke) => toStudioStroke(stroke)),
        ],
        canonicalStart: slice.frame,
        frameCount: 1,
        motion: input.motion,
        mode: input.mode,
        colorize: input.colorize,
        colorizeMix: input.colorizeMix,
        photoWiggle: input.photoWiggle,
        paintSeedVariation: input.paintSeedVariation,
        signal: input.signal,
      });
      if (!rendered.ok) return { kind: 'refused', reason: rendered.error };
      const frame = rendered.frames[0];
      if (!frame || frame.appFrame !== slice.frame) return { kind: 'refused', reason: 'reveal-frame-missing' };
      baked.push({
        appFrame: frame.appFrame,
        frameIndex: slice.slot,
        bytes: frame.bytes,
        width: frame.width ?? canvasWidth,
        height: frame.height ?? canvasHeight,
      });
      anchors.push(...rendered.anchors);
    }
    return { kind: 'baked', frames: baked, anchors };
  };
  // 261101-1pc (Quick C2): the Reveal RUN bake — a Reveal run on a NON-reveal
  // destination. The run's own wash is rendered ONCE for the whole span through
  // the DOCUMENT's placed photo reference (the same seam the Reveal tab and the
  // Quick B tail use) and handed back as the merge sheets for the controller's
  // C1 union/composite. Deliberately NOT `bakeRevealStackTail`: that path unions
  // a destination's recorded events. Render-only — never purges, pins or writes
  // the durable base; the whole picture merge stays in the C1 ports.
  const bakeRevealStackRun = async (input: RotoPlayScriptRevealRunRenderInput): Promise<
    | { kind: 'baked'; frames: readonly { readonly appFrame: number; readonly bytes: Uint8Array }[] }
    | { kind: 'refused'; reason: string }
  > => {
    // A reveal run never pins a pixel base: discard any stage a previously
    // aborted union run left behind so this run's append record applies none.
    pendingStackedScriptBasePinsRef.current.clear();
    const start = input.frames[0];
    if (start === undefined) return { kind: 'refused', reason: 'empty-span' };
    const rendered = await renderRevealTail({
      events: input.scriptEvents,
      canonicalStart: start,
      frameCount: input.frames.length,
      motion: input.motion,
      mode: input.mode,
      colorize: input.colorize,
      colorizeMix: input.colorizeMix,
      photoWiggle: input.photoWiggle,
      paintSeedVariation: input.paintSeedVariation,
      signal: input.signal,
      onProgress: input.onProgress,
    });
    if (!rendered.ok) return { kind: 'refused', reason: rendered.error };
    return {
      kind: 'baked',
      frames: rendered.frames.map((frame) => ({ appFrame: frame.appFrame, bytes: frame.bytes })),
    };
  };
  // 261030-np9 (D-03/D-04): per-key rail scripts land in the SAME aquarelle
  // timeline the live sheet writes, with mutation ids from the ONE ledger. A
  // replace REPLACES a key's script (purge + known-empty pin); an append adds
  // this run's strokes to the key's existing script, never purges, and applies
  // the staged PRE-RUN base pin (WR-01) once the controller's commit succeeded.
  const recordRailKeyScripts = (input: {
    readonly keyIds: readonly string[];
    readonly slices: readonly RailKeyScriptResult[];
    readonly recordMode: 'append' | 'replace' | 'none';
  }) => {
    const launch = launchContextRef.current;
    // 261031-qps: a pixel-only rail's Keep-OFF publication records nothing —
    // no purge, no null pin; its picture already carries the run.
    if (input.recordMode === 'none') return;
    // WR-01: the append recording is the ONLY consumer of a staged union pin,
    // and it runs strictly after the controller's successful commit. A refused
    // bake or a pre-commit abort never reaches this seam, so no pin lands.
    const stagedPins = input.recordMode === 'append' ? pendingStackedScriptBasePinsRef.current : null;
    if (!launch) {
      stagedPins?.clear();
      return;
    }
    for (const slice of input.slices) {
      const keyId = input.keyIds[slice.slot];
      if (keyId === undefined) continue;
      if (input.recordMode === 'replace') {
        purgeAquarelleFrameScript(slice.frame);
        // 261030-np9: a rail key's picture is ENTIRELY its script — the baked
        // cache already holds the strokes, so replaying the script over it
        // duplicated every stroke (a moved stroke left its old copy behind).
        // Pin the known-empty base so the rebake reconstructs the frame from
        // blank paper, exactly like a freshly painted key.
        aquarelleDurableBaseByKeyRef.current.set(keyId, null);
      }
      for (const stroke of slice.strokes) {
        const mutationId = paintMutationLedger.allocateStrokeMutation({
          primary: aquarelleStrokeToPaintStroke(stroke, { width: canvasWidth, height: canvasHeight }),
        });
        recordAquarelleStroke(mutationId, stroke, keyId);
      }
      const stagedPin = stagedPins?.get(keyId);
      if (stagedPin !== undefined) {
        pinScriptBase(keyId, stagedPin.resolution, { appFrame: stagedPin.appFrame, source: 'stack-keep-script' });
      }
    }
    stagedPins?.clear();
  };
  // 261101-cd5 UAT: the Run Script dialog's creation defaults persist in the
  // app settings store. The ref is the sync read the controller's ports need;
  // the write is fire-and-forget after the in-memory value is updated.
  const playScriptDefaultsRef = useRef<PlayScriptDialogDefaults | null>(null);
  const playScriptDefaultsDirty = useRef(false);
  useEffect(() => {
    let cancelled = false;
    void getPlayScriptDialogDefaults()
      .then((value) => {
        // A save made while the read was in flight wins — never clobber it.
        if (!cancelled && !playScriptDefaultsDirty.current) playScriptDefaultsRef.current = value;
      })
      .catch(() => { /* settings persistence unavailable (tests/web) */ });
    return () => { cancelled = true; };
  }, []);
  const rotoPlayScript = useRotoPlayScriptController({
    library: rotoScriptLibrary,
    getLaunchContext: () => launchContextRef.current,
    getActiveTrackId: (layerId) => getEfxPaintDocument(layerId)?.activeTrackId ?? '',
    getSelection: () => ({
      kind: currentFrameSelectionKind,
      keyId: currentPhysicalCell.kind === 'real' ? currentPhysicalCell.keyId : null,
      appFrame: currentFrame,
    }),
    getMotion: () => launchContext ? {
      deformation: physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, studioActiveTrackId()).deform,
      position: physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, studioActiveTrackId()).position,
      rotation: physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, studioActiveTrackId()).rotation ?? 0,
      scale: physicPaintStore.getRotoInterpolationSettings(launchContext.layerId, studioActiveTrackId()).scale ?? 0,
    } : { deformation: 0, position: 0, rotation: 0, scale: 0 },
    getPlayScriptDefaults: () => playScriptDefaultsRef.current,
    savePlayScriptDefaults: (value) => {
      playScriptDefaultsDirty.current = true;
      playScriptDefaultsRef.current = value;
      void setPlayScriptDialogDefaults(value).catch(() => { /* best-effort settings write */ });
    },
    // D-08R/D-18: read-only live brush-color port — setBrushColor remains the sole writer;
    // the controller only observes and snapshots settings.color at confirm time.
    getBrushColor: () => settings.color,
    getBackgroundMetadata: () => buildRotoBackgroundMetadata(settings),
    getOperationLocked: () => isPhysicalMutationLocked() || rotoScriptNavigationLocked,
    getSize: () => ({ width: canvasWidth, height: canvasHeight }),
    // 43-06: the durable Loop Clip collection the loop-edit/source-edit modes
    // and the atomic loop ops operate on (43-05 port, wired here).
    getRotoLoopClips: () => (launchContext ? physicPaintStore.getRotoPhysicalLoopClips(launchContext.layerId, studioActiveTrackId()) : PHYSIC_PAINT_ROTO_LOOP_CLIPS_EMPTY),
    // 43-11: opening Loop Edit reads the already-accepted child document
    // synchronously. Mutation commits still request fresh parent authority.
    getLoopEditSnapshot: (placementStart) => {
      if (!launchContext) return null;
      const document = physicPaintStore.getRotoPhysicalDocument(launchContext.layerId, studioActiveTrackId());
      const layerEndExclusive = physicPaintStore.getRotoPhysicalCapacity(launchContext.layerId, studioActiveTrackId());
      if (!document) return null;
      return {
        identities: document.realKeyRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
        physicalCapacity: layerEndExclusive,
        layerEndExclusive,
        remainingCapacity: Math.max(0, layerEndExclusive - placementStart),
        interpolationEnabled: document.interpolation.enabled,
        // 2026-11-05 rail-on-rail law: the in-hand Standard merge derives its
        // Key Rail segments from the accepted document's interpolation breaks.
        incomingInterpolationBreakKeyIds: document.incomingInterpolationBreakKeyIds ?? [],
      };
    },
    getPhysicalDocument: () => (
      launchContext
        ? physicPaintStore.getRotoPhysicalDocument(launchContext.layerId, studioActiveTrackId())
        : null
    ),
    // WR-13: the scalar content revision signal — the Play Script availability
    // snapshot reads this instead of parsing the full document on every render.
    physicalRevision: rotoPhysicalRevision,
    // 52-05 (G-52-3): the Reveal Photo Rail tab ports. The D-12 guard is
    // proactive — no reference → the Photo Reference modal opens directly so the
    // user places a source and returns to the Create Rail dialog. The create
    // port routes through the SAME create-reveal-rail mutation as every reveal
    // path (creation IS the first bake — D-11) and records the unified-ledger
    // undo entry by reference (CR-01).
    hasPhotoReference: () => {
      const document = launchContext ? getEfxPaintDocument(launchContext.layerId) : undefined;
      const reference = document?.photoReference;
      return Boolean(reference && reference.sourceFrameRefs.length > 0);
    },
    photoReferenceRevision: efxPaintVersion,
    openPhotoReference: () => { openReferenceDialog(); },
    createReveal: async (input) => {
      // The Studio child has no hydrated projectStore — carry the launch dims
      // explicitly so a square project never bakes a 1920×1080 landscape mask.
      const carriedLaunch = launchContextRef.current;
      // Engine-2 scripts bake the wash on the same paper Apply uses, so the
      // revealed alpha edges match the sheet.
      const backgroundMetadata = buildRotoBackgroundMetadata(settings);
      const result = await createRevealRail(input.layerId, {
        ...input,
        projectSize: {
          width: carriedLaunch?.width ?? DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH,
          height: carriedLaunch?.height ?? DEFAULT_PHYSICS_PAINT_CANVAS_HEIGHT,
        },
        aquarellePaper: {
          paperId: backgroundMetadata.background,
          grainStrength: backgroundMetadata.grainStrength,
          grainScale: backgroundMetadata.grainScale ?? 1,
          paperEmboss: backgroundMetadata.paperEmboss ?? 0.3,
        },
        // 261030-np9 (D-04): creation records each key's own script through the
        // SAME ledger-backed seam the Paint Rail uses — a reveal creation is
        // always a replace (261031-i54: only a stack run can append).
        recordRailKeyScripts: (entry) => recordRailKeyScripts({ ...entry, recordMode: 'replace' }),
      });
      if (result.ok) {
        if (result.descriptor) rotoMoveHistory.recordBackgroundEdit(result.descriptor);
        // Republish the current key's owner so a prior Brush owner cannot keep
        // Move open after the bake.
        applyFrameModuleState(launchContextRef.current?.startFrame ?? 0);
        return { ok: true };
      }
      return { ok: false, reason: mapRevealRailRejectionReason(result.reason) };
    },
    recordRailKeyScripts,
    // 261031-i54 (Quick A): Keep script ON's raw union re-bake port.
    bakeStackedRailKey,
    // 261031-i54 UAT: the pixel-only rail's composite-over-picture port.
    composeStackedRailKey,
    // 261031-qps (Quick B): the reveal rail's photo-reference tail bake.
    bakeRevealStackTail,
    // 261101-1pc (Quick C2): the Reveal RUN bake on a non-reveal destination.
    bakeRevealStackRun,
    // D-20: the script's natural duration — the progressive schedule builds the
    // drawing stroke by stroke, so one frame per brush is the natural span.
    getScriptNaturalDuration: (scriptId) => rotoScriptLibrary.rows.value.find((row) => row.id === scriptId)?.brushCount ?? null,
    executePhysicalEdit: physicalEditCoordinator.executePhysicalEdit,
    // 261108-o9d: a Key Rail cycle confirm serializes behind a still-settling
    // physical edit instead of being dropped as "not dispatched".
    waitForPhysicalEditSlot: physicalEditCoordinator.waitForPhysicalEditSlot,
    pendingOperationId: physicalEditCoordinator.pendingOperationId,
    acceptedOutput: physicalEditCoordinator.acceptedOutput,
    failureOutput: physicalEditCoordinator.failureOutput,
    stopPlayback: rotoCachedPlayback.stop,
    // 260925-iy6 UAT round 6 ("no work, no log, fail in silent"): the status
    // capsule renders `applyStatus !== 'success' ? applyMessage : null`, so a
    // message written while a prior apply left `applyStatus === 'success'` was
    // stored and then filtered out. Every log must move applyStatus too, or a
    // failure looks like a dead control.
    log: (message, isError) => { setApplyMessage(message); setApplyStatus(isError ? 'error' : 'idle'); if (isError) setLastError(message); },
  }, bridgeMode);
  // 261022-ne3/261022-o2a: the cloned Tools-popover Scripts / Living Script
  // handlers — identity-stable useCallbacks wired into the workflow memo.
  // Bodies mirror the right-panel Scripts-toolbar callbacks so both surfaces
  // behave identically; Load + Apply and Create Rail route through the picker.
  const handleSaveScript = useCallback(() => {
    void rotoScriptLibrary.saveActiveFrame();
  }, [rotoScriptLibrary]);
  // 261022-o2a: the Tools picker intent. Opening stores the intent; picking a
  // row selects that Script in the library FIRST, then runs the intent that
  // opened the picker. The `.peek()` read after `select()` is deliberate:
  // `select` writes `selectedId`, and the play controller's `disabledReason` /
  // the library's `selected` are computeds that recompute synchronously on the
  // next read. A refusal is routed to the existing error channel — the picker
  // never forces the action past a controller guard.
  const openScriptPicker = useCallback((intent: 'load-apply' | 'create-rail') => {
    scriptPickerIntent.value = intent;
  }, []);
  const closeScriptPicker = useCallback(() => {
    scriptPickerIntent.value = null;
  }, []);
  const handleScriptPickerPick = useCallback((id: string) => {
    const intent = scriptPickerIntent.peek();
    scriptPickerIntent.value = null;
    rotoScriptLibrary.select(id);
    if (intent === 'create-rail') {
      const refusal = rotoPlayScript.disabledReason.peek();
      if (refusal) {
        setLastError(refusal);
        return;
      }
      void rotoPlayScript.openConfirmation();
      return;
    }
    if (intent === 'load-apply') void handleSelectedScriptLoadAndApply();
  }, [rotoScriptLibrary, rotoPlayScript, handleSelectedScriptLoadAndApply, setLastError]);
  const clearRotoLoopSelection = useCallback(() => {
    // 261022-mne: rail-selection clears never end the session Solo — it follows
    // the active track instead. This clear is also reached by every frame-cell
    // click (handleSelectTrackFrame), which must not disarm.
    selectedLoopClipIds.value = [];
    loopSelectionAnchorId.value = null;
    selectedLoopClipId.value = null;
  }, []);
  const handleSelectRotoKeyRail = useCallback((
    selection: RotoKeyRailSelection,
    gesture: PhysicsPaintRotoSpacingSelectionGesture = 'plain',
  ) => {
    publishOperationResult(null);
    if (gesture === 'toggle' || gesture === 'range' || gesture === 'union') {
      // Modifier gestures route through the rail-set reducer (D-01): a Key Rail
      // can join, anchor, and leave the set exactly like a Loop Rail.
      // 43.6-08 (M1): a plain-selected rail seeds the set when no set is
      // active, so the first modifier gesture carries it instead of dropping it.
      const target: RailSetIdentity = { kind: 'key-rail', firstKeyId: selection.firstKeyId };
      // 43.6-10 (WR-01): the seed comes from whichever single-rail signal is
      // live — a plain click on either type nulls the other type's signal, so
      // exactly one can be live and the key-rail-first order is deterministic.
      const singleIdentity: RailSetIdentity | null = selectedRotoKeyRail.value !== null
        ? { kind: 'key-rail', firstKeyId: selectedRotoKeyRail.value.firstKeyId }
        : selectedLoopClipId.value !== null
          ? { kind: 'loop', loopId: selectedLoopClipId.value }
          : null;
      const currentSet = seedRailSetSelection(railSetSelection.peek(), singleIdentity);
      const next = updatePhysicsPaintRotoRailSetSelection(currentSet,
        orderedRailSetIdentities,
        target,
        gesture,
      );
      if (next === null) {
        clearRotoLoopSelection();
        railSetSelection.value = null;
        selectedRotoKeyRail.value = null;
        return;
      }
      clearRotoLoopSelection();
      selectedRotoKeyRail.value = null;
      selectedKeyId.value = null;
      selectedKeyIds.value = [];
      selectionAnchorKeyId.value = null;
      rotoSpacingSelection.value = null;
      if (launchContext) {
        physicPaintStore.setRotoPhysicalSelection(
          launchContext.layerId,
          studioActiveTrackId(),
          null,
          currentFrame,
        );
      }
      railSetSelection.value = next;
      return;
    }
    // Plain click collapses the set into the single-rail path (D-04).
    railSetSelection.value = null;
    clearRotoLoopSelection();
    selectedKeyId.value = null;
    selectedKeyIds.value = [];
    selectionAnchorKeyId.value = null;
    rotoSpacingSelection.value = null;
    if (launchContext) {
      physicPaintStore.setRotoPhysicalSelection(
        launchContext.layerId,
        studioActiveTrackId(),
        null,
        currentFrame,
      );
    }
    selectedRotoKeyRail.value = selection;
  }, [clearRotoLoopSelection, currentFrame, launchContext, orderedRailSetIdentities, publishOperationResult, selectedLoopClipId, selectedRotoKeyRail]);
  const handleSelectRotoLoopClip = useCallback((
    loopId: string | null,
    gesture: PhysicsPaintRotoSpacingSelectionGesture = 'plain',
  ) => {
    publishOperationResult(null);
    if (loopId === null) {
      clearRotoLoopSelection();
      railSetSelection.value = null;
      return;
    }
    if (gesture === 'toggle' || gesture === 'range' || gesture === 'union') {
      // Modifier gestures route through the rail-set reducer (D-01): the set is
      // the active scope while non-null; the single-rail signals stay clear.
      // 43.6-08 (M1): a plain-selected rail seeds the set when no set is
      // active, so the first modifier gesture carries it instead of dropping it.
      const target: RailSetIdentity = { kind: 'loop', loopId };
      // 43.6-10 (WR-01): the seed comes from whichever single-rail signal is
      // live — a plain click on either type nulls the other type's signal, so
      // exactly one can be live and the key-rail-first order is deterministic.
      const singleIdentity: RailSetIdentity | null = selectedRotoKeyRail.value !== null
        ? { kind: 'key-rail', firstKeyId: selectedRotoKeyRail.value.firstKeyId }
        : selectedLoopClipId.value !== null
          ? { kind: 'loop', loopId: selectedLoopClipId.value }
          : null;
      const currentSet = seedRailSetSelection(railSetSelection.peek(), singleIdentity);
      const next = updatePhysicsPaintRotoRailSetSelection(currentSet,
        orderedRailSetIdentities,
        target,
        gesture,
      );
      if (next === null) {
        clearRotoLoopSelection();
        railSetSelection.value = null;
        return;
      }
      clearRotoLoopSelection();
      selectedRotoKeyRail.value = null;
      selectedKeyId.value = null;
      selectedKeyIds.value = [];
      selectionAnchorKeyId.value = null;
      rotoSpacingSelection.value = null;
      if (launchContext) {
        physicPaintStore.setRotoPhysicalSelection(
          launchContext.layerId,
          studioActiveTrackId(),
          null,
          currentFrame,
        );
      }
      railSetSelection.value = next;
      return;
    }
    // Plain click collapses the set into the single-rail path (D-04).
    railSetSelection.value = null;
    const currentIds = selectedLoopClipIds.peek();
    const currentAnchor = loopSelectionAnchorId.peek();
    const currentPrimary = selectedLoopClipId.peek();
    const next = updatePhysicsPaintRotoLoopClipSelection(
      currentIds.length > 0 && currentAnchor !== null && currentPrimary !== null
        ? {
          selectedLoopClipIds: currentIds,
          anchorLoopClipId: currentAnchor,
          primaryLoopClipId: currentPrimary,
        }
        : null,
      orderedRotoLoopClipIds,
      loopId,
      gesture,
    );
    if (next === null) {
      clearRotoLoopSelection();
      return;
    }
    selectedRotoKeyRail.value = null;
    selectedKeyId.value = null;
    selectedKeyIds.value = [];
    selectionAnchorKeyId.value = null;
    rotoSpacingSelection.value = null;
    if (launchContext) {
      physicPaintStore.setRotoPhysicalSelection(
        launchContext.layerId,
        studioActiveTrackId(),
        null,
        currentFrame,
      );
    }
    selectedLoopClipIds.value = next.selectedLoopClipIds;
    loopSelectionAnchorId.value = next.anchorLoopClipId;
    selectedLoopClipId.value = next.primaryLoopClipId;
    const selectedGroup = rotoLoopClips.find((loopClip) => loopClip.loopId === next.primaryLoopClipId);
    if (selectedGroup?.scriptId && loopScriptRows.some((row) => row.id === selectedGroup.scriptId)) {
      rotoScriptLibrary.select(selectedGroup.scriptId);
      activeLinkedLoopClipId.value = selectedGroup.loopId;
    }
  }, [clearRotoLoopSelection, currentFrame, launchContext, loopScriptRows, orderedRailSetIdentities, orderedRotoLoopClipIds, publishOperationResult, rotoLoopClips, rotoScriptLibrary, selectedLoopClipId, selectedRotoKeyRail]);
  const handleOpenRotoLoopEdit = useCallback(
    (loopId: string) => {
      selectedLoopClipId.value = loopId;
      return rotoPlayScript.openLoopEdit(loopId);
    },
    [rotoPlayScript],
  );
  // 58-05 (D-01/D-02): Edit Rail and the rail's double-click/Enter both land
  // here. Select FIRST so the Scripts panel is already on the inspector when
  // the modal closes, then open the reduced Cycle dialog. Every branch returns
  // a Promise: the panel prop types the handoff as Promise<unknown> | void and
  // the controller's openKeyRailCycleEdit is always awaited by its caller.
  const handleOpenRotoKeyRailCycleEdit = useCallback(
    (firstKeyId: string) => {
      const segment = keyRailSegmentByFirstKeyId.get(firstKeyId);
      if (segment === undefined) {
        return Promise.resolve({ ok: false, reason: 'This Key Rail no longer exists.' });
      }
      selectedRotoKeyRail.value = { firstKeyId: segment.firstKeyId, keyIds: segment.keyIds };
      return rotoPlayScript.openKeyRailCycleEdit({ firstKeyId: segment.firstKeyId, keyIds: segment.keyIds });
    },
    [keyRailSegmentByFirstKeyId, rotoPlayScript],
  );
  // 58-05 (D-01/D-03): Close dismisses BOTH selection layers. In a 2+ rail set
  // the modifier gesture already nulled selectedRotoKeyRail, so clearing only
  // that signal would let railSetAnchorKeyRailId re-supply the dismissed rail
  // and the takeover would survive Close. Mirrors the key-selection clear path
  // in handleSelectRotoSpacingProxy (setter-only writes; signal refs are stable).
  const handleCloseRotoKeyRail = useCallback(() => {
    selectedRotoKeyRail.value = null;
    railSetSelection.value = null;
  }, []);
  const handleCloseRotoLoopClip = useCallback(() => {
    clearRotoLoopSelection();
  }, [clearRotoLoopSelection]);
  const loopPresentations = useMemo(() => {
    const clipsById = new Map(rotoLoopClips.map((clip) => [clip.loopId, clip]));
    const scriptsById = new Map(loopScriptRows.map((row) => [row.id, row]));
    // 52-03 (D-12/D-13/D-24): the reveal rail's Replay disabled reason needs
    // the reference + script state the presentation cannot see on its own.
    const referencePlaced = launchContext
      ? (getEfxPaintDocument(launchContext.layerId)?.photoReference !== null)
      : undefined;
    return new Map((loopResolutionContext?.ranges ?? []).map((range) => {
      const clip = clipsById.get(range.loopId);
      const sourceScriptName = clip?.scriptId ? scriptsById.get(clip.scriptId)?.name ?? null : null;
      return [
        range.loopId,
        projectPhysicsPaintLoopClipPresentation(range, clip, sourceScriptName, {
          referencePlaced,
          scriptExists: clip?.scriptId ? scriptsById.has(clip.scriptId) : undefined,
        }),
      ] as const;
    }));
  }, [loopResolutionContext, loopScriptRows, rotoLoopClips, launchContext, efxPaintVersion.value]);
  const selectedActionId = rotoScriptLibrary.selectedId.value;
  const selectedAction = selectedActionId === null
    ? null
    : loopScriptRows.find((row) => row.id === selectedActionId) ?? null;
  const linkedRotoGroups = useMemo(
    () => getLinkedRotoGroupsForAction(rotoLoopClips, selectedActionId),
    [rotoLoopClips, selectedActionId],
  );
  const effectiveLinkedGroup = linkedRotoGroups.find((group) => group.loopId === activeLinkedLoopClipId.value)
    ?? chooseCursorRelativeLinkedGroup(linkedRotoGroups, currentFrame);
  const effectiveLinkedGroupIndex = effectiveLinkedGroup
    ? linkedRotoGroups.findIndex((group) => group.loopId === effectiveLinkedGroup.loopId)
    : -1;
  const selectedLoopClip = selectedLoopClipId.value === null
    ? null
    : loopPresentations.get(selectedLoopClipId.value) ?? null;
  // 58-05 (D-01/D-03): the Selected Key Rail inspector, memoized so the
  // right-panel identity memo can compare it with Object.is. Every dependency
  // is stable for an unchanged selection: reconcileRotoKeyRailSelection
  // returns the SAME object while it stays valid, the segment map changes only
  // with keyRailSegments, the anchor is a string | null primitive, and the set
  // size is a number. The anchor fallback is what makes a 2+ rail set reachable
  // (modifier gestures null selectedRotoKeyRail but populate the set), and a
  // null anchor — e.g. after Close cleared both layers — resolves null so the
  // Scripts panel renders its normal content.
  const selectedKeyRailInspector = useMemo(() => {
    const firstKeyId = effectiveSelectedRotoKeyRail?.firstKeyId ?? railSetAnchorKeyRailId;
    if (firstKeyId === null) return null;
    const segment = keyRailSegmentByFirstKeyId.get(firstKeyId);
    if (segment === undefined) return null;
    return projectSelectedKeyRailInspector(segment, { setSize: effectiveRailSetMembers.length });
  }, [effectiveSelectedRotoKeyRail, keyRailSegmentByFirstKeyId, railSetAnchorKeyRailId, effectiveRailSetMembers.length]);
  const resetRotoSpacingSelectionSession = useCallback((options?: { clearClipboard?: boolean }) => {
    rotoSpacingSelection.value = null;
    selectedRotoKeyRail.value = null;
    clearRotoLoopSelection();
    rotoKeyUtilities.resetSession(options);
  }, [clearRotoLoopSelection, rotoKeyUtilities]);
  resetRotoKeySessionRef.current = resetRotoSpacingSelectionSession;
  resetRotoNavigationForLaunchRef.current = rotoNavigation.resetForLaunch;
  // 261027-klx: the app-owned preview base is the reference loader's ONLY
  // target. The observed-arrival and Brush-hydration seams left with engine-1 —
  // watercolor's script never hydrates over a raster base.
  // 3.5 (261027-klx): the persist law reads the WATERCOLOR truth for the frame,
  // never the engine-1 mirror — those stroke arrays stop being populated once
  // acceptance routes through the app-owned ledger, and a painted frame would
  // classify as EMPTY. Payload events are evidence only: a frame whose strokes
  // were all deleted must stay empty (D-15 Dry is global and never owns a frame).
  const getAquarelleFrameTruth = useCallback((frame: number): RotoFrameTruth => {
    const events = getAquarelleEventsForFrame(frame);
    let recordedStrokeCount = 0;
    for (const event of events) {
      if (!isAquarelleDryEvent(event) && !isAquarellePhotoEvent(event)) recordedStrokeCount += 1;
    }
    return {
      recordedStrokeCount,
      payloadEventCount: events.length,
      bgMode: settings.background,
    };
  }, [settings.background]);
  const rotoFrameEditing = useRotoFrameEditingController({
    workflowMode, currentFrame, currentFrameSelectionKind,
    canvasSize: { width: canvasWidth, height: canvasHeight },
    // 261027-klx: the narrow watercolor port is the ONE engine seam. The ref
    // read happens on the `canvasMounted` re-render that follows the layer's
    // port publication.
    engine: aquarelleEnginePortRef.current, launchContext,
    // 3.2: the app-owned preview base is the "engine" the reference loader
    // talks to — the cached key's paint rendered under the live sheet.
    previewBase: rotoPersistence.reference.previewBasePort,
    getFrameTruth: getAquarelleFrameTruth,
    selectedKeyId: selectedKeyId.value,
    selectedRealKey: rotoTimelineModel.selectedRealKey.value,
    currentCell: rotoTimelineModel.currentCell.value,
    editBuffer: {
      dirtyFramesRef: dirtyRotoFramesRef, markDirty: rotoEditBuffer.markDirty,
      undoOverlay: rotoEditBuffer.undoOverlay, redoOverlay: rotoEditBuffer.redoOverlay, clearCachedOverlay: rotoEditBuffer.clearCachedOverlay,
      clearFrame: rotoEditBuffer.clearFrame, snapshotFrame: rotoEditBuffer.snapshotFrame,
    },
    session: { markLiveOverlayDirty: rotoSession.markLiveOverlayDirty, markLiveOverlayEmpty: rotoSession.markLiveOverlayEmpty },
    reference: {
      cachedReferenceUrl: cachedRotoReferenceUrl, cachedRepaintBaseFrame: cachedRotoRepaintBaseFrame,
      // Water color: engine-1 is hidden, so the DOM multiply base IS the
      // visible cached paint beneath the live sheet. Clearing it on the first
      // dirty stroke erased the key's existing paint for the whole stroke and
      // only the next clean frame-enter brought the composite back.
      clearReference: () => {
        if (activeModule.value === 'watercolor') return;
        clearCachedRotoReferenceUrl();
      },
      resetReference: resetCachedRotoReference, setReferenceUrl: setCachedRotoReferenceUrl,
      loadReferenceFrame: loadCachedRotoReferenceFrame,
    },
    clearCachedFrame: rotoPersistence.clearCurrentFrame,
    playback: { stop: rotoCachedPlayback.stop }, syncPendingFrames: syncPendingRotoFrames,
    status: { setApplyStatus, setApplyMessage },
    isMutationLocked: isPhysicalMutationLocked,
  });
  const beginRotoFrameEditImplRef = useRef<(event?: PointerEvent) => void>(() => {});
  // NAV FLUSH (paint-cache-empty-frame-on-key): the aquarelle layer registers a
  // synchronous flush-capture here; navigateToSyncedPhysicalFrame calls it BEFORE
  // flushLivePixels so the frame-leave capture is queued in time (the rAF poll's
  // capture runs one rAF after the flush has already drained).
  // 261027 UAT round 6: an optional trackId pins the capture to the sheet's
  // OWNING track. A track switch flushes the outgoing sheet after the
  // document's active track has already moved to the incoming track.
  const aquarelleFlushCaptureRef = useRef<((captureTrackId?: string) => void) | null>(null);
  // Quick 261019-mj2 Task 3: the aquarelle layer registers a same-frame sheet
  // reset (frame-change branch minus the lastPlayFrame update). Generated-cell
  // self-promotion calls it synchronously before dispatch.
  const clearGeneratedRotoDisplayForPaint = useCallback(() => {
    previewBasePort.clearPreviewBaseImage();
    previewBasePort.resetBackground();
    aquarelleResetSheetRef.current?.();
    aquarelleMergeBaseRef.current = null;
  }, [previewBasePort]);
  beginRotoFrameEditImplRef.current = (event?: PointerEvent) => {
    const launch = launchContextRef.current;
    const document = launch ? physicPaintStore.getRotoPhysicalDocument(launch.layerId, studioActiveTrackId()) : null;
    const paintTarget = document
      ? resolveRotoCompletedGroupPaintTarget(document, currentFrame, currentCellKeyId)
      : null;
    const isNonRealCell = currentFrameSelectionKind === 'empty'
      || currentFrameSelectionKind === 'generated-interpolation';
    // 58: painting a Rail's in-between (or its lifecycle gap) promotes the
    // phase to a real source key, so the rail grows instead of keeping a
    // key-less override or cache-only frame. Every other Group frame keeps the
    // existing source-phase paint route.
    const railPaintTarget = paintTarget?.kind === 'group-frame' && document !== null
      ? resolvePhysicPaintRotoRailKeyInsertTarget({
        identities: document.realKeyRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
        loopClips: document.loopClips,
        appFrame: currentFrame,
      })
      : null;
    // The painted frame itself must become the key; a repeat occurrence keeps
    // the source-phase override route (its key belongs to the first cycle).
    const railPaintPromotion = railPaintTarget !== null
      && railPaintTarget.insertionAppFrame === currentFrame;
    if (!launch || !isNonRealCell || (paintTarget?.kind === 'group-frame' && !railPaintPromotion)) {
      pendingFirstPaintTargetRef.current = null;
      rotoFrameEditing.beginFrameEdit();
      return;
    }
    if (paintTarget?.kind !== 'empty' && !railPaintPromotion) return;
    if (workflowMode !== 'roto' || isPlaying) return;
    if (event) {
      // Never intercept: the engine's own pointerdown starts the stroke on the
      // warm canvas untouched.
      if (event.button !== 0) return;
      const target = event.target;
      if (typeof Element !== 'undefined'
        && target instanceof Element
        && target.closest('.physics-paint-reference-transform, .physics-paint-background-transform, .physics-paint-rail-motion-transform')) return;
      if (activeModule.value === 'watercolor') {
        // lift is erase-like and Dry is a separate action — neither may create
        // a key on a non-real cell. quick 261121-mtu: the ONE paint predicate.
        if (!isAquarellePaintTool(aquarelleActiveTool.value)) return;
      } else {
        // A selected move tool never promotes a blank cell.
        const effectiveToolIsPaint = settings.tool === 'paint';
        if (!effectiveToolIsPaint) return;
      }
    }
    const pending = pendingFirstPaintTargetRef.current;
    if (
      pending
      && pending.launchOperationId === launch.operationId
      && pending.layerId === launch.layerId
      && pending.appFrame === currentFrame
    ) return;
    // Mark the frame dirty WITHOUT markCurrentFrameDirty (it refuses generated
    // frames and would reset the background we are about to clear ourselves).
    rotoEditBuffer.markDirty(currentFrame);
    rotoSession.markLiveOverlayDirty(currentFrame);
    syncPendingRotoFrames();
    if (currentFrameSelectionKind === 'generated-interpolation') clearGeneratedRotoDisplayForPaint();
    // D-14: reserve the NEXT accepted command (no pre-minted operationId) for
    // the composite auto-key undo step, immediately before dispatch.
    rotoMoveHistory.beginAutoKeyPaintGroup();
    void startRotoPaintPromotion({
      source: 'auto-key-paint',
      appFrame: currentFrame,
      selectionKind: currentFrameSelectionKind === 'generated-interpolation' ? 'generated-interpolation' : 'empty',
    });
  };
  // 261022-cfn follow-up: the single-purpose + Rail action (no dropdown) —
  // create a BLANK key that deliberately starts a NEW rail on the current
  // frame. Motion/Static/Reveal rail kinds stay in the sidebar Scripts tab's
  // Create Rail dialog. The strip greys the button on generated in-betweens and
  // linked repeats; this guard repeats the real-key check defensively.
  const handleCreateRotoKeyRail = useCallback(() => {
    const launch = launchContextRef.current;
    if (!launch || workflowMode !== 'roto' || isPlaying) return;
    if (currentFrameSelectionKind === 'real-key') return;
    const appFrame = launch.startFrame;
    void (async () => {
      try {
        const blank = await buildBlankRotoFrame(canvasWidth, canvasHeight, appFrame);
        const ok = await rotoTimelineActions.physicalKeyUtilities.addEmptyKey(
          appFrame,
          {
            frameIndex: blank.frameIndex,
            appFrame,
            bytes: blank.bytes,
            ...(blank.width !== undefined ? { width: blank.width } : {}),
            ...(blank.height !== undefined ? { height: blank.height } : {}),
          },
          { forceNewSegment: true },
        );
        if (!ok) {
          setApplyStatus('error');
          setApplyMessage('Could not create a new Roto rail key.');
        }
      } catch (error) {
        setApplyStatus('error');
        setApplyMessage('Could not create a new Roto rail key.');
        setLastError(error instanceof Error ? error.message : String(error));
      }
    })();
  }, [canvasHeight, canvasWidth, currentFrameSelectionKind, isPlaying, rotoTimelineActions, setApplyMessage, setApplyStatus, setLastError, workflowMode]);
  const beginRotoFrameEdit = useCallback((event?: PointerEvent) => {
    beginRotoFrameEditImplRef.current(event);
  }, []);
  // v2.0.1 UAT: a generated in-between is RENDER-ONLY. A paint press on one is
  // consumed at the canvas-stack capture phase (before any stroke handler), so
  // no live stroke is drawn and no key/override is auto-created — the explicit
  // +Key gesture owns the promotion. Reference/background transforms keep
  // their gestures.
  const blockGeneratedFramePaintPointerDown = useCallback((event: PointerEvent) => {
    if (workflowMode !== 'roto' || isPlaying || currentFrameSelectionKind !== 'generated-interpolation') return false;
    const target = event.target;
    if (typeof Element !== 'undefined'
      && target instanceof Element
      && target.closest('.physics-paint-reference-transform, .physics-paint-background-transform, .physics-paint-rail-motion-transform')) return false;
    const paintToolActive = activeModule.value === 'watercolor'
      ? isAquarellePaintTool(aquarelleActiveTool.value)
      : settings.tool === 'paint';
    if (!paintToolActive) return false;
    pendingFirstPaintTargetRef.current = null;
    setApplyStatus('error');
    setApplyMessage('The current frame is a generated in-between — add a key (+Key) before painting.');
    return true;
  }, [
    workflowMode,
    isPlaying,
    currentFrameSelectionKind,
    activeModule.value,
    aquarelleActiveTool.value,
    settings.tool,
    setApplyStatus,
    setApplyMessage,
  ]);
  acceptRotoScriptBrushRef.current = rotoFrameEditing.acceptScriptBrush;
  // 38-11: rotoFrameEditing's wrapper object is rebuilt per render (its inner
  // callbacks close over a per-render input literal), so callbacks that must
  // stay referentially stable reach it through a ref instead of a hook dep.
  const rotoFrameEditingRef = useRef(rotoFrameEditing);
  rotoFrameEditingRef.current = rotoFrameEditing;
  useRotoBackgroundMetadataSync({
    launchContext,
    settings,
    getActiveTrackId: readDocumentActiveTrackId,
  });
  // 38.1 D-08 link 3: playback availability without a per-render O(N) array
  // build. Equivalence with selectRotoPlaybackAvailable (some-style boolean):
  // no launch -> false; empty list -> false; all-missing -> false; mixed ->
  // true iff any frame resolves.
  // G-52-8 (FIX 2): availability is STRUCTURAL, not pixel-level. The 48-05
  // version flattened EVERY playback frame to answer it — each flatten
  // composites (and, pre-FIX-4, PNG-encoded) a photo-weight raster — 15
  // photo-weight encode storms at every Studio mount and every frame-list
  // change. The flattened raster always exists when the layer document does,
  // so document-presence over the structural frame list answers the same
  // question with zero compositing; the per-tick playback draw still flattens
  // the one frame it shows (program monitor), so no surface loses anything.
  // The memo's return shape and the selectRotoPlaybackAvailable consumer
  // contract are unchanged; recomputes only when the structural frame list or
  // launch identity changes, never on a pure Studio render.
  const rotoPlaybackFrameNumbers = rotoSession.playbackFrameNumbers.value;
  const rotoPlaybackLayerId = launchContext?.layerId ?? null;
  const rotoCachedPlaybackAvailableFrames = useMemo(() => {
    if (rotoPlaybackLayerId === null) return [];
    if (!getEfxPaintDocument(rotoPlaybackLayerId)) return [];
    return rotoPlaybackFrameNumbers.map((appFrame) => ({ appFrame, frame: true }));
  }, [rotoPlaybackLayerId, rotoPlaybackFrameNumbers]);
  const missingConditions = selectPhysicsPaintMissingConditions({
    // 261027-klx: the watercolor sheet IS the engine — a mounted canvas is the
    // readiness signal (the port publication precedes this re-render).
    engineReady: canvasMounted,
    canvasMounted,
    hasLaunchContext: Boolean(launchContext),
    bridgeMode,
    applyStatus,
    isPlaying,
    rotoPlaybackActive: rotoCachedPlayback.isActive,
  });
  const readyToApply = missingConditions.length === 0;
  // 38-11: launchContext identity changes on every navigation (startFrame
  // propagation) and rotoFrameEditing is rebuilt per render — both route
  // through refs so this callback keeps a stable identity across
  // startFrame-only renders. The guards read the exact same live values.
  // 261027-gh9e: latest coordinator fallback without making the Trash
  // callback identity-dependent on the per-render coordinator object.
  const forceClearRotoFrameRef = useRef<(frame: number, size: { width: number; height: number }) => boolean>(() => false);
  forceClearRotoFrameRef.current = (frame, size) => rotoPersistence.forceClearFrame(frame, size);
  const clearActiveSource = useCallback(() => {
    if (isPhysicalMutationLocked() || !launchContextRef.current) return;
    const cleared = rotoFrameEditingRef.current.clearCurrentFrame();
    if (!cleared) {
      // 261027-gh9e: the frame editor's selection guards can refuse even
      // though the frame holds a real key. The Trash is the full test reset —
      // blank the key's cache by frame anyway, then clear the live sheet.
      // Generated/group cells have no real key: the fallback still fails
      // closed.
      if (!forceClearRotoFrameRef.current(currentFrame, { width: canvasWidth, height: canvasHeight })) return;
    }
    // 261027-gh9f (Trash round 3): the visible Water color sheet is the ONLY
    // live surface. Leaving it painted let its next settle / frame-leave
    // capture re-commit the paint over the key the Trash had just blanked —
    // the cache came back. Reset it on BOTH paths (the frame editor's success
    // arm included).
    previewBasePort.clearPreviewBaseImage();
    previewBasePort.resetBackground();
    aquarelleResetSheetRef.current?.();
    aquarelleMergeBaseRef.current = null;
    // 261027-gh9b: Trash is the full test reset. If the frame editor ran it
    // already blanked the key's cached pixels; this drops BOTH script stores
    // (Water color + Brush) exactly like Raster does, but without retaining
    // any raster. 261023-h9v: the completion listener never reacts to
    // 'clear', so this is the ONE explicit drop site outside prune / launch
    // teardown.
    purgeMemoryScriptFrame(currentFrame);
    // 261027-gh9c: the key's pre-script raster is stale after a full reset —
    // drop it so the next stroke re-pins the blank key as its durable base
    // (same ordering law as Raster).
    const clearedCell = resolveStudioScriptCell(currentFrame);
    if (clearedCell !== null && clearedCell.kind === 'real' && typeof clearedCell.keyId === 'string') {
      aquarelleDurableBaseByKeyRef.current.delete(clearedCell.keyId);
      aquarelleRecoveredBaseKeyIdsRef.current.delete(clearedCell.keyId);
    }
    // quick-261025-awl (D-02/D-03): the explicit clear can empty the frame —
    // refresh OUTSIDE the module gate so the owner lock can never go stale.
    applyFrameModuleState(currentFrame);
    rotoScript.notifySourceRevision();
  }, [applyFrameModuleState, canvasHeight, canvasWidth, currentFrame, previewBasePort, resolveStudioScriptCell, rotoScript]);
  // 261029: the C shortcut's confirmed clear — close first so the modal guard
  // is gone before the mutation, then run the exact Trash action.
  const handleConfirmClearShortcut = useCallback(() => {
    closeClearConfirm();
    clearActiveSource();
  }, [clearActiveSource, closeClearConfirm]);
  // 261101-o2m (Draft mode). Draft ON suspends the watercolor re-render ONLY:
  // every edit still commits to the script (and the ledger), while the
  // committed sheet keeps its last rendered pixels. The ONE recompute lives in
  // `settleDraftScript` below — the strip's OFF click, the dialog close, the
  // frame change, play and the save/export flush all join it and ACT on its
  // result. It mints no undo entry: unlike `handleRebakeScript` it never
  // re-rolls a paint seed. quick-261211-gem: a CLEAN session (nothing armed
  // `draftPixelsDirty`) leaves through that same seam with NO recompute — the
  // frozen sheet already IS the committed render; a dirty session still runs
  // the full settle.
  const draftArmPromiseRef = useRef<Promise<boolean> | null>(null);
  const armDraftBase = useCallback((): Promise<boolean> => {
    // Single-flight: a double ON click must not run two base recoveries.
    if (draftArmPromiseRef.current) return draftArmPromiseRef.current;
    const run = (async () => {
      const playFrame = launchContextRef.current?.startFrame ?? 0;
      // The durable-base recovery is a PRE-EDIT contract (261028-k03d): it
      // bakes the PRE-edit script against the committed display. Resolve it
      // BEFORE the first Draft edit can mutate the script.
      const armed = await ensureAquarelleDurableBaseRef.current(playFrame);
      // Frame-binding guard: the arm resolved THIS frame's base. If the Studio
      // moved on while it ran, the live frame is unarmed — leave Draft OFF and
      // let the next ON click arm the new frame.
      const liveFrame = launchContextRef.current?.startFrame ?? 0;
      if (!armed || liveFrame !== playFrame) {
        setLastError(DRAFT_ARM_REFUSAL_MESSAGE);
        setApplyMessage(DRAFT_ARM_REFUSAL_MESSAGE);
        setApplyStatus('error');
        scriptApplyRefusalOwnedRef.current = true;
        return false;
      }
      return true;
    })().finally(() => {
      draftArmPromiseRef.current = null;
    });
    draftArmPromiseRef.current = run;
    return run;
  }, [setApplyMessage, setApplyStatus, setLastError]);
  const draftSettlePromiseRef = useRef<Promise<boolean> | null>(null);
  // 62-04 (D-13): the ONE immediate path-edit bake currently in flight. The
  // undo router awaits this exact promise after cancelling the pending record.
  const pathEditApplySettledRef = useRef<Promise<boolean> | null>(null);
  const settleDraftScript = useCallback((): Promise<boolean> => {
    // D-04: with Draft OFF and clean pixels every exit is a pure no-op — no
    // await, no microtask, so the Live laws keep their exact tick.
    if (!draftMode.peek() && !draftPixelsDirty.peek()) return Promise.resolve(true);
    // Single-flight: two exits racing each other join ONE recompute.
    if (draftSettlePromiseRef.current) return draftSettlePromiseRef.current;
    // 61-27 (IN-02): a settle the gates refuse is still a REFUSAL — it
    // publishes one bounded line through the shared capsule before resolving
    // false, so every caller's fail-closed abort (the track switch included)
    // is visible. This refusal owns no sheet state, so it never claims
    // `scriptApplyRefusalOwnedRef` — that flag would swallow another surface's
    // message.
    if (
      isPhysicalMutationLocked()
      || rotoScript.applying.peek()
      || rotoScript.mutationLocked.peek()
      || isAquarelleScriptEditInFlight()
    ) {
      setApplyMessage(DRAFT_SETTLE_BUSY_MESSAGE);
      setApplyStatus('error');
      setLastError(DRAFT_SETTLE_BUSY_MESSAGE);
      return Promise.resolve(false);
    }
    // quick-261211-gem: a CLEAN Draft session armed nothing, so the frozen
    // sheet IS the committed render (KEY = CACHE) — skip the invalidate, the
    // durable-base recovery, the sheet reset, the bake and the deferred
    // snapshot/revision/module writes (`shouldDeferSave` never engaged). The
    // flip runs through the ONE latch setter (the cache eye and Preview
    // follow) and resolves true synchronously: no promise registration is
    // needed — the single-flight join and the busy gate above already covered
    // a concurrent settle, and a synchronous flip has no race window.
    if (draftMode.peek() && !draftPixelsDirty.peek()) {
      setDraftMode(false);
      return Promise.resolve(true);
    }
    const run = (async () => {
      const playFrame = launchContextRef.current?.startFrame ?? 0;
      setAquarelleScriptEditInFlight(true);
      try {
        rotoPersistence.invalidateLivePixels(playFrame);
        // Belt: the entry arm already resolved this base; the ensure is a fast
        // no-op for every ordinary key.
        await ensureAquarelleDurableBaseRef.current(playFrame);
        aquarelleResetSheetRef.current?.();
        const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
        if (!ok) {
          const error = rotoScript.error.peek();
          const message = buildRotoScriptApplyRefusalMessage(error)
            ?? error?.message
            ?? 'Could not re-render the watercolor script — Draft stays on and the next exit retries.';
          setLastError(message);
          setApplyMessage(message);
          setApplyStatus('error');
          scriptApplyRefusalOwnedRef.current = true;
          // No snapshot restore: there is no single edit to revert, and BOTH
          // Draft and the dirty flag stay set — the next exit retries.
          return false;
        }
        // The recompute landed: clear the invariant FIRST, then leave Draft —
        // the setter refuses to leave while the pixels are dirty.
        setDraftPixelsDirty(false);
        setDraftMode(false);
        // The script-snapshot write was deferred for the whole session; the
        // recompute has landed, so re-arm it now.
        studioScriptSnapshot.markDirty();
        rotoScript.notifySourceRevision();
        applyFrameModuleState(playFrame);
        return true;
      } finally {
        setAquarelleScriptEditInFlight(false);
      }
    })().finally(() => {
      draftSettlePromiseRef.current = null;
    });
    draftSettlePromiseRef.current = run;
    return run;
  }, [applyFrameModuleState, isPhysicalMutationLocked, rotoPersistence, rotoScript, setApplyMessage, setApplyStatus, setLastError]);
  /**
   * 261101-o2m (CR-01): the ONE guarded active-track switch.
   *
   * A track switch commits the session to the incoming track: the commit
   * effect below captures the OUTGOING sheet, saves its script and then wipes
   * every session buffer (`rotoEditBuffer.resetForLaunch`,
   * `resetAquarelleRecordState`). Popping a dirty Draft through that tail is
   * pure data loss — the capture freezes the PRE-Draft sheet into the outgoing
   * key, `saveNow()` silently no-ops behind `shouldDeferSave`, and the resets
   * then drop the only copy of the committed script. So EVERY switch runs the
   * ONE Draft recompute first and ABORTS on refusal (fail closed: the session
   * never leaves the outgoing track over stale pixels).
   *
   * With Draft OFF and clean pixels the switch stays fully synchronous — no
   * await, no microtask — so the click laws keep their exact tick.
   */
  const switchActiveTrack = useCallback((
    layerId: string,
    trackId: string,
    after?: () => void,
  ): void => {
    // The ONLY raw active-track write in the Studio: both paths commit here.
    const commitSwitch = () => {
      setActiveTrackId(layerId, trackId);
      after?.();
    };
    if (!draftMode.peek() && !draftPixelsDirty.peek()) {
      commitSwitch();
      return;
    }
    void settleDraftScript()
      .then((settled) => {
        // Fail closed: a refused recompute keeps the session on the outgoing
        // track. Every false exit from the settle has published its reason
        // (61-27 IN-02), so this aborted switch is never silent.
        if (!settled) return;
        commitSwitch();
      })
      .catch((error) => {
        console.error('[PhysicsPaintStudio] Draft settle before the track switch failed:', error);
      });
  }, [settleDraftScript]);
  /**
   * 261101-o2m (D-04, play exit): ONE wrapper for BOTH play entry points — the
   * keyboard actions object (bare Space) and the view model's
   * `onToggleRotoPlayback` prop. Playback over the frozen sheet is never
   * allowed: the settle runs first and a refused recompute leaves playback
   * stopped (fail closed). Depends on the stable `toggle` member, never the
   * fresh-per-render hook wrapper (the `rotoMoveHistory` law below).
   */
  const handleToggleRotoPlayback = useCallback(() => {
    void settleDraftScript().then((settled) => {
      if (settled) rotoCachedPlayback.toggle();
    });
  }, [rotoCachedPlayback.toggle, settleDraftScript]);
  // quick-261109-pwt: the destination frame whose frame-leave capture was still
  // pending when this navigation loaded its cached base; consumed by the settle
  // effect below.
  const pendingDestinationCaptureRef = useRef<{ frame: number; generation: number } | null>(null);
  const navigateToSyncedPhysicalFrame = useCallback(async (frame: number) => {
    if (!Number.isInteger(frame) || frame < 0) return false;
    const navigationSyncStartedAtMs = performance.now();
    const destinationCell = launchContext
      ? physicPaintStore.getRotoPhysicalProjection(launchContext.layerId, studioActiveTrackId())?.cells[frame] ?? null
      : null;
    const destinationKind = destinationCell?.kind ?? (launchContext ? 'none' : 'no-launch');
    // A new navigation resets the status capsule: the previous operation's
    // rejection/success text no longer applies once the playhead moves, so the
    // capsule falls back to the ambient frame context ("Empty frame • Frame N").
    setApplyStatus('idle');
    setApplyMessage(null);
    // 260902-cfa (D-02): a seek-while-playing navigation keeps the playback
    // timer running through the flush and re-anchors audio at the new cursor
    // (rotoCachedPlayback.seek below); an idle seek keeps the current no-op
    // stop (the monitor stop funnel is idempotent).
    const wasPlaying = rotoCachedPlayback.isActive;
    if (!wasPlaying) {
      rotoCachedPlayback.stop();
    }
    // 38.1 D-05: begin the navigation generation BEFORE any await so a newer
    // navigation started during the flush supersedes this one.
    const generation = rotoNavigationGeneration.begin();
    if (launchContext) {
      // 261101-o2m (D-04, frame-change exit): the ONE Draft recompute runs
      // FIRST — before the frame-leave capture below — because that capture
      // persists the OUTGOING frame: settling afterwards would enqueue the
      // frozen pre-Draft sheet. A refused recompute ABORTS the navigation
      // before anything is captured, written or cleared, and a navigation
      // superseded during the await yields the canvas to the newer intent.
      // The two-flag peek keeps the Live law synchronous: with Draft OFF and
      // clean pixels this block adds no await and no microtask, so the
      // key-selection write below keeps its exact tick (the 2-click family).
      if (draftMode.peek() || draftPixelsDirty.peek()) {
        const draftSettled = await settleDraftScript();
        if (!draftSettled) return false;
        if (!rotoNavigationGeneration.isLatest(generation)) return false;
      }
      // 47 close-out: set the primary key selection SYNCHRONOUSLY, before the
      // flush — the post-flush write ran after the paint, so the first click's
      // selection was never visible (the 2-click bug) and a second click
      // superseded the first navigation. The store read is synchronous; a
      // superseded navigation re-sets it for the newer frame.
      const selectedRecord = physicPaintStore.getRotoRealKeyRecordByAppFrame(launchContext.layerId, studioActiveTrackId(), frame);
      const nextSelectedKeyId = selectedRecord?.keyId ?? null;
      if (selectedKeyId.peek() !== nextSelectedKeyId) selectedKeyId.value = nextSelectedKeyId;
      physicPaintStore.setRotoPhysicalSelection(launchContext.layerId, studioActiveTrackId(), selectedKeyId.value, frame);
      const flushFinalizationsStartedAtMs = performance.now();
      // The ledger's no-op drain keeps the ordering seam (watercolor finalizes
      // its stroke synchronously at stroke end).
      rotoMutationPort.flushPendingStrokeFinalizations?.();
      recordPhysicsPaintPerformance({ stage: 'nav.flushStrokeFinalizations', category: 'sync-cpu', durationMs: performance.now() - flushFinalizationsStartedAtMs, timestamp: performance.now(), sourceFrame: frame });
      // 52.1 (paint-loss fix + scrub regression): snapshot the live canvas
      // SYNCHRONOUSLY before engine.clear() so the flush's produce (which runs
      // on the microtask) reuses this copy instead of re-reading the cleared
      // canvas. The canvas paint below stays in the navigation intent tick —
      // it must NOT block on the flush's encode + parent push, or the scrub
      // release settle stalls (the "image scrub no work" regression).
      const snapshotStartedAtMs = performance.now();
      // NAV FLUSH: force the aquarelle frame-leave capture BEFORE the live-pixel
      // flush — the rAF poll would queue it one rAF after scheduleRotoStartFramePropagation,
      // i.e. after this flush has already drained (the empty-frame-on-return race).
      aquarelleFlushCaptureRef.current?.();
      // quick-261025-awl (D-02): an EXPLICIT selection switches the module
      // BEFORE hydration reads activeModule, so the destination's single owner
      // governs the attach. Playback and mid-drag scrubs never switch.
      if (!wasPlaying && !rotoCachedPlayback.isActive) applyFrameModuleState(frame);
      rotoPersistence.snapshotLivePixels(currentFrame);
      recordPhysicsPaintPerformance({ stage: 'nav.snapshotLivePixels', category: 'sync-cpu', durationMs: performance.now() - snapshotStartedAtMs, timestamp: performance.now(), sourceFrame: frame });
      const flushPromise = rotoPersistence.flushLivePixels(currentFrame);
      setCachedRotoReferenceUrl(null);
      // quick-261109-pwt: sample the destination's pending capture BEFORE the
      // synchronous destination load below. `flushLivePixels` opens the queue
      // gate globally, so a capture refused mid-navigation may still be retried
      // — the arm is what repairs a destination loaded pre-capture. A
      // destination that is already the displayed frame needs no arm: the
      // navigation's own flush is that identity's flush.
      pendingDestinationCaptureRef.current = frame !== currentFrame && rotoPersistenceRef.current.hasPendingLivePixelsForFrame(frame)
        ? { frame, generation }
        : null;
      const clearAndLoadStartedAtMs = performance.now();
      // 261027-klx: the app-owned preview base replaces engine-1's surface —
      // wipe the cached base, then load the destination's cached pixels.
      previewBasePort.clearPreviewBaseImage(true);
      previewBasePort.resetBackground(true);
      loadCachedRotoReferenceFrame(frame, previewBasePort);
      recordPhysicsPaintPerformance({ stage: 'nav.engineClearLoad', category: 'sync-cpu', durationMs: performance.now() - clearAndLoadStartedAtMs, timestamp: performance.now(), sourceFrame: frame, branch: destinationKind });
      recordPhysicsPaintPerformance({ stage: 'nav.preAwait', category: 'sync-cpu', durationMs: performance.now() - navigationSyncStartedAtMs, timestamp: performance.now(), sourceFrame: frame, branch: destinationKind });
      try {
        await flushPromise;
      } catch {
        // studio-realm-divergence probe: the doc cursor was ALREADY written to
        // `frame` above, but this abort skips the startFrame propagation below
        // — the two cursors diverge for the rest of the session.
        setApplyStatus('error');
        setApplyMessage(`Could not save Roto frame ${currentFrame} before navigation.`);
        return false;
      }
      // 38.1 D-05: superseded navigation — a newer intent owns the canvas. The
      // paint above already happened, but a superseded navigation never
      // propagates and never repaints.
      if (!rotoNavigationGeneration.isLatest(generation)) {
        return false;
      }
      // 38.1-07: post-flush neighbor pickup — a generated destination repaints
      // once so it picks up the just-flushed neighbor key pixels. The kind
      // check reads the O(1) cached projection — never
      // getRotoPhysicalRenderSource, which would run the interpolation render.
      // 47 close-out UAT round 9: read the LIVE active track — after a track
      // switch the launch snapshot still points at the previous track.
      if (physicPaintStore.getRotoPhysicalProjection(launchContext.layerId, studioActiveTrackId())?.cells[frame]?.kind === 'generated') {
        const postFlushRepaintStartedAtMs = performance.now();
        setCachedRotoReferenceUrl(null);
        previewBasePort.clearPreviewBaseImage(true);
        previewBasePort.resetBackground(true);
        loadCachedRotoReferenceFrame(frame, previewBasePort);
        recordPhysicsPaintPerformance({ stage: 'nav.postFlushRepaint', category: 'sync-cpu', durationMs: performance.now() - postFlushRepaintStartedAtMs, timestamp: performance.now(), sourceFrame: frame });
      }
    }
    // 38.1 D-04: the startFrame update — the full-Studio-render driver via
    // currentFrame — is rAF-batched so a click burst coalesces to at most one
    // Studio render per animation frame showing the LATEST frame.
    scheduleRotoStartFramePropagation(frame);
    pendingFrameSyncRef.current = frame;
    const frameSyncStartedAtMs = performance.now();
    await sendPhysicPaintFrameSyncMessage(frame, bridgeMode);
    recordPhysicsPaintPerformance({ stage: 'nav.frameSync', category: 'async-elapsed', durationMs: performance.now() - frameSyncStartedAtMs, timestamp: performance.now(), sourceFrame: frame });
    // 260902-cfa (D-02): the single audio funnel for the seek path — active →
    // re-anchor + playAtCursor full audio seek-restart at the new cursor;
    // idle → positionedAt silent re-anchor. D-02 amendment: while the ruler
    // scrub gesture is armed, the idle case routes to scrub (audible snippet
    // through the monitor) instead of the silent seek. No other audio wiring
    // lives here.
    if (scrubActiveRef.current) {
      rotoCachedPlayback.scrub(frame);
    } else {
      rotoCachedPlayback.seek(frame);
    }
    return true;
  }, [applyFrameModuleState, bridgeMode, currentFrame, launchContext, loadCachedRotoReferenceFrame, previewBasePort, rotoCachedPlayback, rotoMutationPort, rotoNavigationGeneration, rotoPersistence, rotoKeyRecords, scheduleRotoStartFramePropagation, selectedKeyId, setCachedRotoReferenceUrl, settleDraftScript]);
  // quick-261109-pwt: settle the destination frame's pending cache capture once it is displayed.
  useEffect(() => {
    const armed = pendingDestinationCaptureRef.current;
    // `currentFrame` moving to the destination is what marks it displayed
    // (startFrame is propagated one rAF after the navigation).
    if (armed === null || armed.frame !== currentFrame) return;
    if (!rotoNavigationGeneration.isLatest(armed.generation)) {
      pendingDestinationCaptureRef.current = null;
      return;
    }
    // Run-time read: the playback object's identity changes every render, so it
    // must not be a dependency. An active run owns the display.
    if (rotoCachedPlayback.isActive) {
      pendingDestinationCaptureRef.current = null;
      return;
    }
    // Consume the arm BEFORE any await so a re-run can never double-flush.
    pendingDestinationCaptureRef.current = null;
    void (async () => {
      try {
        if (rotoPersistenceRef.current.hasPendingLivePixelsForFrame(armed.frame)) {
          await rotoPersistenceRef.current.flushLivePixels(armed.frame);
        }
      } catch (error) {
        // The commit may already have landed; continue to the comparison.
        console.error('[PhysicsPaintStudio] pending destination capture flush failed', error);
      }
      if (!rotoNavigationGeneration.isLatest(armed.generation)) return;
      if ((launchContextRef.current?.startFrame ?? -1) !== armed.frame) return;
      const displayed = findCachedRotoDisplayFrame(armed.frame);
      const applied = cachedRotoRepaintBaseFrameRef.current;
      if (displayed === null && applied === null) return;
      // The store keeps a payload's byte carrier stable between commits, so
      // reference equality IS content identity — same bytes never reload.
      if (displayed !== null && applied !== null && displayed.bytes === applied.bytes) return;
      // The loader's plain-refresh guard refuses an explicit base reload for the
      // same frame, so force the same sequence the generated post-flush repaint
      // uses.
      setCachedRotoReferenceUrl(null);
      previewBasePort.clearPreviewBaseImage(true);
      previewBasePort.resetBackground(true);
      loadCachedRotoReferenceFrame(armed.frame, previewBasePort);
    })();
  }, [currentFrame, findCachedRotoDisplayFrame, loadCachedRotoReferenceFrame, previewBasePort, rotoNavigationGeneration, setCachedRotoReferenceUrl]);
  // 47-01 (TML-03): the canvas reference image is track-scoped. The document's
  // active track can change with no runtime content mutation (row click,
  // addTrack, duplicateTrack) and its visibility can flip through
  // setTrackVisible — both change the displayed frame without touching the
  // runtime content revisions. This effect re-resolves the reference for the
  // new display state (active track + hide/solo truth table); plain store
  // mutations (rename, opacity) hit the same clock but keep the display state
  // and no-op. The mount run no-ops on the engine: the engine-ready path loads
  // the current frame through the live active track.
  const lastReferenceDisplayStateRef = useRef<string | null>(null);
  // 48-06 (UAT-A): the last track the frame-indexed edit state was built for.
  const lastEditStateTrackIdRef = useRef<string | null>(null);
  // 261027 UAT round 8: the track the LIVE paint session belongs to — the
  // track whose sheet, timeline and snapshot binding are mounted. Anchors and
  // captures MUST resolve against this, never the live document id. On-disk
  // evidence: the document moved to track B while the session stayed bound to
  // track A, so B's strokes were anchored/captured with A's content — one
  // track's script and key overwrote the other's. Set at the launch bind and
  // at the switch commit (when the sheet becomes the incoming track's).
  const aquarelleSessionTrackIdRef = useRef<string | null>(null);
  useEffect(() => {
    const lc = launchContextRef.current;
    if (!lc?.layerId) return;
    const trackId = studioActiveTrackId();
    if (!trackId) return;
    const visible = resolvePhysicPaintTrackVisibility(lc.layerId, trackId);
    const displayState = `${trackId}:${visible ? 'visible' : 'hidden'}`;
    // 261027 UAT round 8: the session must follow the document even when the
    // display state was already recorded — the display-state guard used to be
    // the ONLY trigger, so a document/session split could persist silently and
    // one track's script and pixels were written under the other's key.
    const sessionTrackId = aquarelleSessionTrackIdRef.current;
    const boundSnapshotTrackId = studioScriptSnapshotIdentityRef.current?.trackId ?? null;
    const sessionNeedsCommit =
      lastEditStateTrackIdRef.current !== trackId
      || (sessionTrackId !== null && sessionTrackId !== trackId)
      || (boundSnapshotTrackId !== null && boundSnapshotTrackId !== trackId);
    const displayStateChanged = displayState !== lastReferenceDisplayStateRef.current;
    if (!displayStateChanged && !sessionNeedsCommit) return;
    lastReferenceDisplayStateRef.current = displayState;
    // 48-06 (UAT-A): the frame-indexed edit state (frameStates, preview/captured/
    // confirmed frames, dirty/editable sets, live-overlay counts, cached repaint
    // base) holds TRACK-scoped content in studio-wide buffers. An in-place
    // active-track switch (row click, cross-track click, add, duplicate) must
    // reset it exactly like a launch replacement does — otherwise the next
    // physical edit's ownership rebuild reads the previous track's frames as
    // unowned and fails closed ("Frame-indexed child state is not completely
    // owned by the pre-state real-key identities"), and the failed edit's
    // recovery lease then disables every paint tool. A visibility flip of the
    // SAME track keeps the buffers (same content authority, same track).
    if (sessionNeedsCommit) {
      // 261101-o2m (CR-01): BELT — every switch entry runs `switchActiveTrack`,
      // which settles the ONE Draft recompute before the document moves, so
      // this tail must never see dirty Draft pixels. If one ever slips through
      // (a store-level switch outside the six entry points), refuse the tail:
      // the capture below would freeze the PRE-Draft sheet into the outgoing
      // key, `saveNow()` is deferred to a no-op by `shouldDeferSave`, and the
      // resets would then wipe the only copy of the committed script. Staying
      // bound to the outgoing track is recoverable; the wipe is not.
      if (draftMode.peek() || draftPixelsDirty.peek()) return;
      // 261027 UAT round 6: the flush below must target the OUTGOING track.
      // `setActiveTrackId` already moved the document, and the capture chain
      // resolves its target from the live active track — so without this the
      // outgoing sheet was committed onto the INCOMING track's key (track B's
      // cache overwrote track A's key). Round 8: the OUTGOING track is the
      // SESSION pin — the track whose sheet is actually mounted.
      const outgoingTrackId = sessionTrackId ?? lastEditStateTrackIdRef.current;
      const hadPreviousTrack = outgoingTrackId !== null && outgoingTrackId !== trackId;
      if (hadPreviousTrack) {
        // quick-261023-l35 Task 3 (T-261023-l35-03/-07): the outgoing
        // track's script is captured and SAVED BEFORE any reset — without
        // this, the module stores would hold the outgoing track's strokes
        // and the next save would write them under the incoming key, the
        // exact cross-track mix the brief forbids.
        // 261101-o2m (CR-01): the local lock on the one irreversible step —
        // never snapshot a frozen Draft sheet into the outgoing key (the same
        // law as the post-replay capture gate in `runScriptReplay`). The
        // early return above is the primary gate; this keeps the capture
        // itself fail-closed.
        if (!draftMode.peek() && !draftPixelsDirty.peek()) {
          aquarelleFlushCaptureRef.current?.(outgoingTrackId ?? undefined);
        }
        // 261027 UAT round 10: a track switch replaces the sheet's OWNER.
        // The capture above resolved its canvas eagerly, but the aquarelle
        // engine itself was never cleared on a track switch (only a frame
        // change clears), so the incoming track's strokes painted on top of
        // the outgoing track's settled sheet — the user-visible "the under
        // track blends with the foreground colour" — and the next capture
        // committed the mixed sheet into the incoming key. Reset is also the
        // sheet-session end (merge-base pin) and stamps the outgoing stroke's
        // measured settle before the save below.
        aquarelleResetSheetRef.current?.();
        void studioScriptSnapshot.saveNow();
      }
      rotoEditBuffer.resetForLaunch();
      rotoPersistence.confirmedFramesRef.current = new Map();
      rotoEditableFramesRef.current = [];
      cachedRotoReferenceUrlRef.current = null;
      cachedRotoRepaintBaseFrameRef.current = null;
      setCachedRotoRepaintBaseFrame(null);
      // quick-261023-l35: the watercolor timeline is track-scoped — a
      // cross-track switch must drop it fail-closed so no previous-track
      // entry can hydrate or draw on the new track.
      resetAquarelleRecordState();
        // Bind the incoming key and restore it. Never awaited: this effect is
        // synchronous, and the controller's generation guard — bumped by every
        // bind — discards an earlier in-flight decode on a rapid double
        // switch. The incoming restore prunes to the incoming track's
        // getRotoRealKeyRecords frames.
        const incomingProjectId = lc.project?.projectId ?? '';
        if (incomingProjectId) {
          const incomingIdentity: StudioScriptSnapshotIdentity = {
            projectId: incomingProjectId,
            layerId: lc.layerId,
            trackId,
          };
          studioScriptSnapshotIdentityRef.current = incomingIdentity;
          studioScriptSnapshot.bind(incomingIdentity);
          void studioScriptSnapshot.restore().then((restored) => {
            // quick-261025-awl (D-02): a track switch rebuilds the frame's
            // stores — republish the owner BEFORE the mutation-clock early
            // return so switching to a script-less track unlocks.
            applyFrameModuleState(launchContextRef.current?.startFrame ?? currentFrame);
            if (restored.maxRestoredMutationId <= 0) return;
            // 261027-klx: the app-owned ledger IS the mutation clock — a
            // max-raise makes every restored id unreachable.
            paintMutationLedger.reserveNextMutationId(restored.maxRestoredMutationId + 1);
          });
        } else {
          studioScriptSnapshotIdentityRef.current = null;
          studioScriptSnapshot.bind(null);
        }
      // The session is committed to the incoming track: from here every
      // anchor, capture and save resolves to it.
      lastEditStateTrackIdRef.current = trackId;
      aquarelleSessionTrackIdRef.current = trackId;
    }
    setCachedRotoReferenceUrl(null);
    previewBasePort.clearPreviewBaseImage(true);
    previewBasePort.resetBackground(true);
    previewBasePort.clear();
    // A hidden active track stays a blank canvas (hide/solo truth table); any
    // other switch reloads the current frame through the newly active track.
    if (visible) {
      loadCachedRotoReferenceFrame(currentFrame, previewBasePort);
    }
    // studio-realm-divergence probe: at every real track-switch commit record
    // the armed cross-track guard, the document cursor and the launch cursor —
    // the stale-doc barrier compares exactly these two cursors, and this is
    // the ONE place they are re-synchronized on a switch.    // Re-seed the studio selection on the newly active track at the cursor —
    // the same resets the launch-replacement path applies, for an in-place
    // track switch (a stale key/rail selection must never leak across tracks).
    // 47 close-out: a cross-track click applied its selection synchronously in
    // the click handler — reseeding to the OLD cursor would overwrite it, so
    // the ref guard skips the reseed for exactly this switch commit.
    if (crossTrackSelectionPendingRef.current) {
      crossTrackSelectionPendingRef.current = false;      return;
    }
    const selectedRecord = physicPaintStore.getRotoRealKeyRecordByAppFrame(lc.layerId, trackId, currentFrame);
    const nextSelectedKeyId = selectedRecord?.keyId ?? null;
    if (selectedKeyId.peek() !== nextSelectedKeyId) selectedKeyId.value = nextSelectedKeyId;
    physicPaintStore.setRotoPhysicalSelection(lc.layerId, trackId, selectedKeyId.value, currentFrame);    selectedKeyIds.value = selectedKeyId.value === null ? [] : [selectedKeyId.value];
    selectionAnchorKeyId.value = selectedKeyId.value;
    rotoSpacingSelection.value = null;
    railSetSelection.value = null;
    selectedLoopClipId.value = null;
    selectedLoopClipIds.value = [];
    selectedRotoKeyRail.value = null;
    loopSelectionAnchorId.value = null;
    activeLinkedLoopClipId.value = null;
    // The lane's cached-frame fills are track-scoped too: the synchronous
    // guard above useRotoTimelineModel owns latestRotoFramesRef on the switch
    // render (47 close-out UAT round 9 — no one-render stale paint).
  }, [applyFrameModuleState, efxPaintVersion.value, currentFrame, loadCachedRotoReferenceFrame, previewBasePort, setCachedRotoReferenceUrl]);
  rotoNavigation.configureRuntimePort({ navigateToSyncedFrame: navigateToSyncedPhysicalFrame });
  rotoNavigation.configureDisplayPort({
    restoreFrame: (effect) => {
      const frame = effect.restore.frame;
      // 38.1 D-03/D-04: canvas paint first within this flow; the startFrame
      // update propagates through the same rAF scheduler as navigation.
      if (effect.restore.kind === 'load-real-key' || effect.restore.kind === 'blank-real-key') {
        loadCachedRotoReferenceFrame(frame, previewBasePort);
      }
      else if (effect.restore.kind === 'clear-blank') {
        previewBasePort.clearPreviewBaseImage(true);
        previewBasePort.resetBackground(true);
      }
      scheduleRotoStartFramePropagation(frame);
    },
    clearCanvas: (frame) => {
      if (frame !== currentFrame) return;
      previewBasePort.clearPreviewBaseImage(true);
      previewBasePort.resetBackground(true);
      // quick-261025-awl (D-02/D-03): the display clear changed the owner.
      applyFrameModuleState(frame);
    },
    navigate: navigateToSyncedPhysicalFrame,
    clearCachedReferenceFrame: rotoPersistence.removeCachedFrame,
  });
  // 261029-lsr: the ONE replay entry every script-backed undo/redo goes
  // through — the `aquarelle-script` route and a recorded stroke's Cmd+Z.
  // `invalidateLivePixels` runs FIRST (inside the orchestrator, synchronously,
  // before any await): `applyAquarelleTimeline` force-flushes pending live-pixel
  // captures at its own first await, so a capture queued before the undo must
  // already be dead by then. Durable-base recovery precedes the edit build
  // (R-1: recovery bumps `aquarelleStrokesRevision`, so an edit built earlier
  // would carry a stale `after.revision`). The guard block runs BEFORE the
  // playback stop: a refused Cmd+Z must neither kill a queued capture nor stop
  // playback (D-07).
  // 261029-lsr: a RECORDED STROKE's undo and redo take their pixels from the
  // watercolor engine's own tile undo/redo — the same mechanism a brush stroke
  // already uses — instead of resetting the sheet and re-rendering the whole
  // frame. The script still mutates through the identical edit swap, so display
  // and script stay in step. Scoped to the stroke route only: `aquarelle-script`
  // edits (delete/move/appearance/transform) re-bake, because their script
  // mutation has no one-step engine history to pair with. A tile step can be
  // spent (a capture or an earlier redo moved the history), so the route
  // retries once with a full re-bake.
  const runScriptReplay = useCallback(async ({
    direction,
    editId,
    prepare,
    onStep,
    tileHistory = false,
    skipCapture = false,
  }: {
    direction: AquarelleReplayDirection;
    editId?: number;
    prepare?: () => number | null;
    onStep?: (step: AquarelleReplayStep) => void;
    /** 261029-lsr: drive the pixels from the engine's own undo/redo tiles. */
    tileHistory?: boolean;
    /** 261029-lsr UAT row 4: the auto-key composite deletes the key next. */
    skipCapture?: boolean;
  }): Promise<boolean> => {
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    if (isPhysicalMutationLocked()) {
      return false;
    }
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) {
      return false;
    }
    if (isAquarelleScriptEditInFlight()) {
      return false;
    }
    rotoCachedPlayback.stop();
    // WR-01: hold the in-flight flag across the WHOLE replay (set after the
    // guard so a re-entrant call still refuses itself, before the first await):
    // two rapid Cmd+Z presses must not both mint an edit, and the loser must
    // not delete the winner's cached id on its way out.
    setAquarelleScriptEditInFlight(true);
    try {
      const replayed = await runAquarelleScriptReplay({
        direction,
        editId,
        onStep,
        ports: {
          invalidate: () => {
            rotoPersistence.invalidateLivePixels(playFrame);
          },
          ensureBase: () => ensureAquarelleDurableBaseRef.current(playFrame),
          prepare,
          restore: (targetEditId, dir) => restoreAquarelleEditSnapshot(targetEditId, dir),
          resetSheet: () => {
            // 261101-o2m (Draft): a Draft edit is a synchronous script commit —
            // the sheet still shows the last Live render and must not be reset.
            if (draftMode.peek()) return;
            // The tile path keeps the live sheet — no reset, no flash.
            if (tileHistory) return;
            aquarelleResetSheetRef.current?.();
          },
          rebake: () => {
            // 261101-o2m (Draft): `restore` already swapped the script, so the
            // pixels now lag it — mark them dirty and report success without
            // touching the engine. The ONE exit recompute catches up later.
            if (draftMode.peek()) {
              setDraftPixelsDirty(true);
              return Promise.resolve(true);
            }
            // The engine's tile undo/redo IS the pixel side of this command.
            // It restores the exact sheet step without re-rendering.
            if (tileHistory) {
              return Promise.resolve(direction === 'undo' ? rotoFrameEditing.undo() : rotoFrameEditing.redo());
            }
            return rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
          },
          rollback: (revert) => {
            restoreAquarelleSnapshotRaw(revert);
          },
          notify: () => { rotoScript.notifySourceRevision(); },
          publishOwner: () => { applyFrameModuleState(playFrame); },
        },
      });
      // The sheet now holds exactly the post-command image (the script swapped
      // and the tile history restored the pixels), so SNAPSHOT it into the
      // frame cache — a capture, never a re-render. Without this the cache
      // would keep the pre-undo pixels until some later capture.
      // 261029-lsr UAT row 4: the auto-key composite skips it — the key is
      // deleted immediately after, and this commit would advance the document
      // revision under the coordinator's own flush and fail the key replay.
      // 261101-o2m (Draft): never snapshot either — a Draft edit is a
      // synchronous script commit, so the sheet still holds the last Live
      // render and capturing it would freeze those stale pixels in the cache.
      if (replayed && tileHistory && !skipCapture && !draftMode.peek()) {
        aquarelleCaptureFrameRef.current(
          playFrame,
          () => aquarelleEnginePortRef.current?.exportCanvas('transparent') ?? null,
        );
      }
      return replayed;
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
  }, [isPhysicalMutationLocked, rotoScript, rotoPersistence, rotoFrameEditing]);
  // 261029-lsr: the manual escape hatch (rail button + Shift+R). It is the SAME
  // reset-and-replay the script edits run, with no script change — the operator
  // forces the frame back to its bake when a display ever looks wrong.
  const handleRebakeScript = useCallback(async () => {
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    if (staticControlsLocked) return;
    if (operationInFlight.peek()) return;
    if (isPhysicalMutationLocked()) return;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return;
    if (isAquarelleScriptEditInFlight()) return;
    if (!hasAquarellePaintScriptForFrame(playFrame)) return;
    setAquarelleScriptEditInFlight(true);
    try {
      rotoPersistence.invalidateLivePixels(playFrame);
      await ensureAquarelleDurableBaseRef.current(playFrame);
      // 261031-cf9: mint the re-roll edit AFTER the durable-base recovery (which
      // can bump the revision) and while this handler owns the in-flight gate.
      // A committed re-bake re-rolls every ON stroke of the frame as ONE
      // undoable command; OFF frames mint nothing.
      const rerollEditId = beginAquarellePaintSeedRerollEdit(playFrame, true);
      aquarelleResetSheetRef.current?.();
      // 261123-pee (HOLD-WET): the re-render keeps the key WET — the bake
      // commits the live wet look (no end settle, recorded Drys filtered).
      const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame), 'wet');
      if (!ok) {
        // Roll the re-roll back with the failed re-bake (authority-checked).
        if (rerollEditId !== null) restoreAquarelleEditSnapshot(rerollEditId, 'undo');
        return;
      }
      // Record only a SUCCESSFUL re-bake (the displayed texture changed).
      if (rerollEditId !== null) aquarelleScriptEditRecorderRef.current?.(rerollEditId);
      rotoScript.notifySourceRevision();
      applyFrameModuleState(playFrame);
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
  }, [staticControlsLocked, isPhysicalMutationLocked, rotoScript, rotoPersistence, applyFrameModuleState, operationInFlight]);
  const rotoMoveHistory = useRotoPhysicalEditHistory<RotoEditableState>({
    identity: launchContext ? {
      launchOperationId: launchContext.operationId,
      layerId: launchContext.layerId,
      projectContextId: launchContext.project?.contextId ?? null,
      capacity: rotoPhysicalCapacity,
      trackId: studioActiveTrackId(),
    } : null,
    availability: historyAvailability,
    coordinator: {
      executePhysicalEdit: physicalEditCoordinator.executePhysicalEdit,
      pendingOperationId: physicalEditCoordinator.pendingOperationId,
      acceptedOutput: physicalEditCoordinator.acceptedOutput,
    },
    recordsPort: {
      getRecords: (layerId) => physicPaintStore.getRotoRealKeyRecords(layerId, studioActiveTrackId()),
      getInterpolation: (layerId) => physicPaintStore.getRotoPhysicalInterpolationState(layerId, studioActiveTrackId()),
      getCapacity: (layerId) => physicPaintStore.getRotoPhysicalCapacity(layerId, studioActiveTrackId()),
      raiseCapacity: (layerId, capacity) => physicPaintStore.setRotoPhysicalCapacity(
        layerId,
        studioActiveTrackId(),
        capacity,
      ),
      getLoopClips: (layerId) => physicPaintStore.getRotoPhysicalLoopClips(layerId, studioActiveTrackId()),
      getRailMotions: (layerId, trackId) => physicPaintStore.getRotoPhysicalRailMotions(layerId, trackId),
      getIncomingInterpolationBreakKeyIds: (layerId) => physicPaintStore.getRotoPhysicalIncomingInterpolationBreakKeyIds(layerId, studioActiveTrackId()),
      replaceIncomingInterpolationBreakKeyIds: (layerId, keyIds) => (
        physicPaintStore.replaceRotoPhysicalIncomingInterpolationBreakKeyIds(layerId, studioActiveTrackId(), keyIds)
      ),
      replaceLoopClips: (layerId, loopClips) => physicPaintStore.replaceRotoPhysicalLoopClips(layerId, studioActiveTrackId(), loopClips),
      replaceRecords: replacePhysicalRecordsWithOwnership,
    },
    getLiveSourceSnapshot: () => {
      const liveLaunch = launchContextRef.current;
      const layerId = liveLaunch?.layerId ?? '';
      const records = layerId ? physicPaintStore.getRotoRealKeyRecords(layerId, studioActiveTrackId()) : [];
      const liveSelectedKeyId = selectedKeyId.peek();
      const selectedRecord = liveSelectedKeyId === null
        ? null
        : records.find((record) => record.keyId === liveSelectedKeyId) ?? null;
      return {
        launchOperationId: liveLaunch?.operationId ?? '',
        layerId,
        projectContextId: liveLaunch?.project?.contextId ?? null,
        records,
        groupOverrideRecords: layerId
          ? physicPaintStore.getRotoGroupOverrideRecords(layerId, studioActiveTrackId())
          : [],
        interpolation: layerId
          ? physicPaintStore.getRotoPhysicalInterpolationState(layerId, studioActiveTrackId())
          : PHYSIC_PAINT_ROTO_INTERPOLATION_DISABLED,
        loopClips: layerId
          ? physicPaintStore.getRotoPhysicalLoopClips(layerId, studioActiveTrackId())
          : PHYSIC_PAINT_ROTO_LOOP_CLIPS_EMPTY,
        railMotions: layerId
          ? physicPaintStore.getRotoPhysicalRailMotions(layerId, studioActiveTrackId())
          : PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY,
        incomingInterpolationBreakKeyIds: layerId
          ? physicPaintStore.getRotoPhysicalIncomingInterpolationBreakKeyIds(layerId, studioActiveTrackId())
          : [],
        capacity: layerId ? physicPaintStore.getRotoPhysicalCapacity(layerId, studioActiveTrackId()) : 0,
        selectedKeyId: selectedRecord?.keyId ?? null,
        selectedAppFrame: selectedRecord?.appFrame ?? null,
        currentAppFrame: liveLaunch?.startFrame ?? 0,
      };
    },
    referencedActionHistory: rotoScriptLibrary.referencedActionHistory,
    // 261022-pim: one watercolor delete + re-bake is one ledger command. The
    // snapshot swap is revision-authoritative (a newer script mutation fails
    // closed), and the re-bake runs through the SAME shared Apply path.
    // 261029-lsr: a RECORDED stroke's paint undo/redo takes the same path — the
    // live sheet is reset and re-baked from the mutated script, so the frame
    // can never drift from its bake. Unrecorded strokes keep `undoPaint()`.
    aquarelleScriptHistory: {
      replay: async (editId, direction) => {
        let attempted = false;
        const onStep = (step: AquarelleReplayStep) => {
          if (step === 'invalidate') attempted = true;
        };
        const replayed = await runScriptReplay({ direction, editId, onStep });
        if (replayed) return true;
        // Stacked stroke edits: undoing/redoing one edit bumps the shared
        // revision, so the NEXT edit's attempted side is stale even though the
        // live content is exactly that side. Re-seat it and retry ONCE; a
        // foreign script edit never matches and still fails closed.
        if (!attempted || !reanchorAquarelleEditFromLiveContent(editId, direction)) return false;
        return runScriptReplay({ direction, editId });
      },
      // R-2: no tombstone term — a just-deleted stroke still answers true so its
      // REDO can route through the script.
      // 261029-lsr UAT: the registry drops a stroke when its key vanishes (the
      // auto-key undo deletes that key), but the ledger's undo edit still owns
      // the script side — a redo must keep routing through the script.
      hasRecordedStroke: (mutationId) => (
        getRecordedAquarelleStroke(mutationId) !== undefined
        || aquarelleStrokeEditIdsRef.current.has(mutationId)
      ),
      // The `onStep` stream is the discriminator for a failed replay:
      // `enteredReplay` false means the guard block refused before the module
      // ran (no step emitted) — nothing happened, so a transient refusal must
      // NOT consume the recorded edit. `reachedRebake` true is the only proof
      // the restore succeeded and `restoreAquarelleSnapshotRaw` therefore ran,
      // so the re-anchor is confined to that self-inflicted revision drift and
      // never forgives a foreign script mutation. The re-anchor runs for BOTH
      // directions — it is symmetric (undo re-seats `after`, redo re-seats
      // `before`), and a redo that never re-anchors would fail the same guard
      // forever. Only the dead-id DROP is undo-specific: `enteredReplay &&
      // !reachedRebake` is a CACHED id the ledger can no longer serve (most
      // commonly a 10-entry eviction) — dropping it lets the next Cmd+Z rebuild
      // the edit from live state instead of replaying a dead id forever. A redo
      // needs its live cached edit to retry and could never reconstruct the
      // WITHOUT side without it, so a failed redo re-anchors the same way and
      // never drops.
      replayStroke: async (mutationId, direction, options) => {
        const skipCapture = options?.skipCapture === true;
        // The recorded-script timeline is GLOBAL, but the re-bake is per-frame:
        // a stroke recorded on another frame is refused (fail closed, mirroring
        // `aquarelleStrokesOnFrame`) so its history entry is never consumed
        // while the current frame's pixels cannot change.
        const stroke = getRecordedAquarelleStroke(mutationId);
        // Foreign frame: the recorded-script timeline is GLOBAL while the bake
        // is per-frame — replaying here would pop the entry with no visible
        // change (CR-02).
        const foreignFrame = stroke !== undefined
          && (stroke.playFrame ?? 0) !== (launchContextRef.current?.startFrame ?? 0);
        // A cached undo edit outlives the registry entry when the stroke's key
        // was deleted (the auto-key composite) — its script side is still live.
        const cached = aquarelleStrokeEditIdsRef.current.get(mutationId);
        if (foreignFrame || (stroke === undefined && cached === undefined)) {
          return false;
        }
        let enteredReplay = false;
        let reachedRebake = false;
        const onStep = (step: AquarelleReplayStep) => {
          if (step === 'invalidate') enteredReplay = true;
          if (step === 'rebake') reachedRebake = true;
        };
        // 261029-lsr UAT: a STACKED redo. Every earlier undo moved the global
        // `aquarelleStrokesRevision`, so this edit's live side (registered at
        // its own undo, or built then) no longer matches — without re-seating
        // it, only the single most-recent stroke could ever be redone. Safe by
        // the ledger's linear discipline: any NEW edit discards the redo stack,
        // so the only mutations between this entry's undo and this redo are the
        // sibling undos of the same stack.
        if (direction === 'redo' && cached !== undefined) {
          reanchorAquarelleEditRevision(cached, 'redo');
        }
        // The stroke route — and ONLY it — takes the engine's tile history
        // instead of a frame re-bake.
        const tileHistory = true;
        const prepareUndo = () => {
          // `runScriptReplay` already holds the in-flight gate for this
          // replay, so the build passes `ownedInFlight` — otherwise the
          // builder's own guard would refuse the edit and every recorded
          // stroke's Cmd+Z would be a silent no-op (261029-lsr UAT row 1).
          const created = beginAquarelleStrokeUndoEdit(mutationId, true);
          if (created !== null) aquarelleStrokeEditIdsRef.current.set(mutationId, created);
          return created;
        };
        const attempt = async (useCached: boolean, useTile: boolean): Promise<boolean> => {
          if (useCached) {
            return runScriptReplay({ direction, editId: cached, onStep, tileHistory: useTile, skipCapture });
          }
          if (direction === 'redo') return false;
          return runScriptReplay({ direction, onStep, tileHistory: useTile, skipCapture, prepare: prepareUndo });
        };
        let ok = await attempt(cached !== undefined, tileHistory);
        // 261029-lsr UAT: a cached tile history can no longer apply (the sheet
        // or the engine's own history moved since the edit was recorded). The
        // old code returned false and the operator's NEXT click did the work,
        // which read as "one invisible stroke to undo". Retry once with a full
        // script re-bake, which does not depend on engine tile state.
        if (!ok && cached !== undefined && direction === 'undo') {
          // The fresh build REPLACES the cached id on success; a refused build
          // falls through to the cleanup below, which drops the stale id.
          ok = await attempt(false, false);
        }
        if (!ok && cached !== undefined && direction === 'redo') {
          // Stacked redos exhaust the engine's tile history after a couple of
          // steps; the recorded edit still re-bakes the frame from the script.
          reanchorAquarelleEditRevision(cached, 'redo');
          ok = await attempt(true, false);
        }
        if (ok) return true;
        if (enteredReplay) {
          const editId = aquarelleStrokeEditIdsRef.current.get(mutationId);
          const reanchored = reachedRebake && editId !== undefined && reanchorAquarelleEditRevision(editId, direction);
          // Only an UNDO drops the cached id: a redo needs its edit to retry.
          if (!reanchored && direction === 'undo') aquarelleStrokeEditIdsRef.current.delete(mutationId);
        }
        return false;
      },
    },
    // 261027-klx: watercolor's controller undo/redo moves the live sheet and
    // the script store together — there is no separate engine-1 ledger to
    // refresh afterwards.
    undoPaint: () => rotoFrameEditing.undo(),
    redoPaint: () => rotoFrameEditing.redo(),
    // 261123-pee CR-01: the Dry ledger's engine-stack alignment guard.
    peekUndoKind: () => aquarelleEnginePortRef.current?.peekUndoKind() ?? null,
    peekRedoKind: () => aquarelleEnginePortRef.current?.peekRedoKind() ?? null,
  });
  // 261031-cf9: render-body ref write (the handleAquarelleAppearanceStrokes
  // precedent) — the Rebake handler above records its re-roll edit through it
  // once the re-bake succeeded, without depending on the hook in its dep array.
  aquarelleScriptEditRecorderRef.current = rotoMoveHistory.recordAquarelleScriptEdit;

  // 38-11: the history hook returns a fresh wrapper object per render, but
  // its inner undo/redo callbacks are stable (useCallback over the stable
  // publishAvailability). Depending on the inner callbacks keeps these
  // wrappers referentially stable across startFrame-only renders; behavior
  // is byte-identical.
  const rotoMoveHistoryUndo = rotoMoveHistory.undo;
  const rotoMoveHistoryRedo = rotoMoveHistory.redo;
  // PAPER-03 (2026-11-02): a background descriptor restores the DOCUMENT, but
  // the Studio settings and the active track's paper mirror are derived state.
  // Rehydrate them from the restored fallback after undo/redo so a paper edit
  // actually steps back (and forward) on screen, not just on disk.
  const syncBackgroundSettingsFromDocument = useCallback(() => {
    const lc = launchContextRef.current;
    const layerId = lc?.layerId;
    if (!layerId) return;
    const document = getEfxPaintDocument(layerId);
    // 64-19 (CR-01 / MED-17): the light diff runs BEFORE the fallback early
    // return — a document with no background fallback can still carry a light,
    // and an undo/redo that changed it must re-light the visible frame. The
    // FIRST call records the baseline WITHOUT baking; the last-seen signature
    // advances only after a real bake (the relight run owns that write).
    const previousLightSignature = lastSyncedLightSignatureRef.current;
    const currentLight = document?.light;
    if (previousLightSignature === null) {
      lastSyncedLightSignatureRef.current = lightSignature(currentLight);
    } else if (lightChangeNeedsRelight(previousLightSignature, currentLight)) {
      committedFrameRelightRef.current?.request();
    }
    // quick 261213-tpo (L6): the tuning diff — the light diff's exact twin,
    // same baseline semantics. The FIRST call records the baseline WITHOUT
    // baking; a later call (undo/redo) whose document tuning differs
    // re-hydrates the live mirror. The relight run owns the baseline advance
    // (only after a real bake).
    // pressure-size-rerender (2026-12-21): the FULL signature still decides
    // hydration (the live mirror carries pressureSize for FUTURE strokes), but
    // the RELIGHT gate compares the RENDER signature
    // (`solidTuningRenderSignature` drops pressureSize) — a pressureSize-only
    // undo/redo re-hydrates the mirror and never re-bakes the visible frame.
    const previousTuningSignature = lastSyncedTuningSignatureRef.current;
    const currentTuningSignature = solidTuningSignature(document?.solidTuning);
    if (previousTuningSignature === null) {
      lastSyncedTuningSignatureRef.current = currentTuningSignature;
    } else if (previousTuningSignature !== currentTuningSignature) {
      hydrateSolidTuningFromDocument();
    }
    const previousTuningRenderSignature = lastSyncedTuningRenderSignatureRef.current;
    if (previousTuningRenderSignature === null) {
      lastSyncedTuningRenderSignatureRef.current = solidTuningRenderSignature(document?.solidTuning);
    } else if (tuningChangeNeedsRelight(previousTuningRenderSignature, document?.solidTuning)) {
      committedFrameRelightRef.current?.request();
    }
    const fallback = document?.background.fallback;
    if (!fallback) return;
    const hydrated = applyBackgroundFallbackToSettings(fallback);
    setSettings((current) => (
      current.background === hydrated.background
      && current.grainStrength === hydrated.grainStrength
      && current.grainScale === hydrated.grainScale
      && current.paperEmboss === hydrated.paperEmboss
        ? current
        : {
          ...current,
          background: hydrated.background,
          grainStrength: hydrated.grainStrength,
          grainScale: hydrated.grainScale,
          paperEmboss: hydrated.paperEmboss,
        }
    ));
    const trackId = document?.activeTrackId ?? trackIdOfLaunch(lc);
    if (trackId) {
      physicPaintStore.setRotoBackgroundMetadata(layerId, trackId, buildRotoBackgroundMetadata(hydrated));
    }
  }, [setSettings, hydrateSolidTuningFromDocument]);
  // 261029-lsr UAT row 5 (user decision): cached playback is a read-only
  // preview — undo/redo are inert until it stops. Pressing Cmd+Z while playing
  // is a no-op, never a hidden document edit under the playing frames.
  // 62-04 (D-13/D-14): undo targets the edit under the user's finger. Three
  // ordered branches:
  //  1. An immediate path-edit bake is still in flight. Cancel its token so the
  //     sequence publishes neither terminal, await that exact bake, then replay
  //     THIS editId through the shipped revision-authoritative route — never a
  //     stack pop, because the cancelled run wrote no ledger entry and a pop
  //     would consume the previous edit. A refused replay re-seats the
  //     attempted side from the live content and retries once, the shipped
  //     replay shape.
  //  2. The curve session's deferred settle is in flight (D-14). Await the
  //     single-flight settle, then fall through: the ordinary undo runs against
  //     a settled script and sheet, and the top entry is this edit.
  //  3. The shipped history undo, unchanged.
  const undo = useCallback(async () => {
    if (isPlaying) return false;
    if (operationInFlight.peek()) return false;
    const record = vectorPathSession.pendingPathEditApply.peek();
    if (record !== null) {
      vectorPathSession.cancelPathEditApply(record.token);
      await pathEditApplySettledRef.current;
      let changed = await runScriptReplay({ direction: 'undo', editId: record.editId });
      if (!changed) {
        reanchorAquarelleEditFromLiveContent(record.editId, 'undo');
        changed = await runScriptReplay({ direction: 'undo', editId: record.editId });
      }
      if (changed) {
        rotoScript.notifySourceRevision();
        syncBackgroundSettingsFromDocument();
      }
      return changed;
    }
    if (draftSettlePromiseRef.current !== null) {
      await draftSettlePromiseRef.current;
    }
    const changed = await rotoMoveHistoryUndo();
    if (changed) {
      rotoScript.notifySourceRevision();
      syncBackgroundSettingsFromDocument();
    }
    return changed;
  }, [rotoMoveHistoryUndo, rotoScript, isPlaying, syncBackgroundSettingsFromDocument, runScriptReplay, operationInFlight]);
  const redo = useCallback(async () => {
    if (isPlaying) return false;
    if (operationInFlight.peek()) return false;
    const changed = await rotoMoveHistoryRedo();
    if (changed) {
      rotoScript.notifySourceRevision();
      syncBackgroundSettingsFromDocument();
    }
    return changed;
  }, [rotoMoveHistoryRedo, rotoScript, isPlaying, syncBackgroundSettingsFromDocument, operationInFlight]);

  // 52.1 (undo/redo shortcut): Cmd+Z / Cmd+Shift+Z are intercepted by the native
  // macOS menu at the Cocoa layer and emitted as menu:undo / menu:redo events —
  // the Studio's onKeyDown never sees them. Listen for those events and route to
  // the Studio's own undo/redo, gated on document.hasFocus() so the main window's
  // listener (which also receives the broadcast) never double-fires.
  // The handlers are read through refs so the listeners install ONCE. Keying
  // the effect on [undo, redo] tore them down and rebuilt them on every stroke
  // (both callbacks change identity on each history revision), which is churn
  // at best and left Tauri unlistening ids it no longer held — the repeated
  // "undefined is not an object (evaluating 'listeners[eventId].handlerId')".
  const menuUndoRef = useRef(undo);
  const menuRedoRef = useRef(redo);
  useEffect(() => {
    menuUndoRef.current = undo;
    menuRedoRef.current = redo;
  }, [undo, redo]);

  useEffect(() => {
    let disposed = false;
    const pending: Array<() => void> = [];
    // Idempotent and rejection-safe: Tauri throws when asked to remove an id it
    // no longer holds, and an unlisten can already be queued when the Studio
    // unmounts.
    const cleanup = () => {
      for (const un of pending.splice(0, pending.length)) {
        try {
          const result: unknown = un();
          if (result instanceof Promise) result.catch(() => {});
        } catch {
          // The listener is already gone; nothing to unregister.
        }
      }
    };
    const install = async () => {
      try {
        const eventApi = await import('@tauri-apps/api/event');
        if (typeof eventApi.listen !== 'function') return;
        pending.push(await eventApi.listen('menu:undo', () => {
          if (document.hasFocus()) void menuUndoRef.current();
        }));
        pending.push(await eventApi.listen('menu:redo', () => {
          if (document.hasFocus()) void menuRedoRef.current();
        }));
        if (disposed) cleanup();
      } catch {
        // menu events are macOS-only; ignore elsewhere
      }
    };
    void install();
    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  const requestRotoFrameNavigation = rotoNavigation.requestNavigation;
  usePhysicsPaintLaunchIntegration({
    lifecycle: {
      pendingFrameSyncRef,
      pendingApplyRef,
      activeOperationIdRef,
      prepareScriptLaunchReplacement: rotoScript.prepareLaunchReplacement,
      preparePlaybackSettingsLaunchReplacement: () => rotoPlaybackSettingsController.hasPending()
        ? rotoPlaybackSettingsController.flush()
        : Promise.resolve(),
      completeScriptLaunchReplacement: rotoScript.completeLaunchReplacement,
      cancelPhysicalEditForLaunch: () => { physicalEditCoordinator.cancelPhysicalEdit('launch-replacement'); },
      disposePhysicalEditSettlement: () => { physicalEditCoordinator.cancelPhysicalEdit('disposal'); },
    },
    state: {
      setLaunchContext, setSettings, setApplyStatus, setApplyMessage, setLastError,
    },
    peekLaunchContext: () => launchContextRef.current,
    resetPersistenceForLaunch: rotoPersistence.resetForLaunch,
    resetNavigationForLaunchRef: resetRotoNavigationForLaunchRef,
    hydratePlaybackSettingsForLaunch: rotoPlaybackSettingsController.hydrateForLaunch,
    previewBase: previewBasePort,
    resetCachedReference: resetCachedRotoReference,
    loadCachedReferenceFrame: (frame, readyEngine) => { loadCachedRotoReferenceFrame(frame, readyEngine ?? null); },
    onSettledLaunchContext: (context) => {
      // quick 261230-gft follow-up 3: seed activeLaunchOperationByLayer +
      // projectStore.projectContextId from the REAL settled context — the
      // native Studio URL carries flat params, so the main.tsx URL seed sees
      // no context envelope. The recovery settle's stale guard validates
      // against exactly these two.
      registerPhysicPaintStudioLaunchAuthority(context);
      // quick-261023-o3n: every settled project-context republish is the
      // save-as / rebind seam — refresh the live capability BEFORE the script
      // library consumes the context, so the NEXT snapshot write targets the
      // new package instead of the previous one.
      studioScriptSnapshotAuthorityRef.current = context.project?.scriptLibraryAuthority ?? null;
      void rotoScriptLibrary.updateProjectContext(context);
    },
    // quick-261023-l35/o3n: restore the Studio script BEFORE the launch context
    // is published, so the first frame render already sees the restored
    // timeline instead of flashing an empty script. The package copy is read
    // first through the authority; the app cache is only the missing-copy
    // fallback. Awaited by the launch integration; never rejects.
    restoreStudioScriptSnapshot: async (context, document) => {
      // The incoming settled context is the only correct authority source
      // here: `launchContextRef` still holds the PREVIOUS launch context at
      // this moment. Set BEFORE the identity guard and the restore.
      studioScriptSnapshotAuthorityRef.current = context.project?.scriptLibraryAuthority ?? null;
      const carriedTrackId = (document as { activeTrackId?: unknown } | null | undefined)?.activeTrackId;
      const projectId = context.project?.projectId ?? '';
      const layerId = context.layerId ?? '';
      const trackId = typeof carriedTrackId === 'string' ? carriedTrackId : '';
      // 261027 UAT round 4: this restore runs BEFORE the launch context is
      // published, so it is the FIRST place the incoming launch's durable-base
      // map can be established. Pin its launch key here so the post-publish
      // reset effect recognizes this launch and leaves the seeded map intact;
      // a repeated restore of the SAME launch keeps session-pinned bases.
      const durableBaseLaunchKey = `${context.operationId}:${layerId}`;
      if (aquarelleDurableBaseLaunchKeyRef.current !== durableBaseLaunchKey) {
        aquarelleDurableBaseLaunchKeyRef.current = durableBaseLaunchKey;
        aquarelleDurableBaseByKeyRef.current = new Map();
        aquarelleRecoveredBaseKeyIdsRef.current = new Set();
      }
      if (!projectId || !layerId || !trackId) {
        // No durable project identity (legacy parse tolerance) or no active
        // track: the launch cannot key a cache. Bind nothing rather than
        // guess a key — a wrong key would mix projects or layers.
        studioScriptSnapshotIdentityRef.current = null;
        studioScriptSnapshot.bind(null);
        aquarelleSessionTrackIdRef.current = null;
        // quick-261025-awl (D-02): launch settle with no durable identity —
        // still publish the start frame's owner.
        applyFrameModuleState(context.startFrame);
        return;
      }
      const identity: StudioScriptSnapshotIdentity = { projectId, layerId, trackId };
      studioScriptSnapshotIdentityRef.current = identity;
      studioScriptSnapshot.bind(identity);
      // 261027 UAT round 8: the launch session belongs to the carried track.
      aquarelleSessionTrackIdRef.current = trackId;
      const restored = await studioScriptSnapshot.restore();
      if (restored.maxRestoredMutationId > 0) {
        // 3.6: the app-owned ledger is the ONLY mutation clock. It exists for
        // the whole Studio lifetime, so the launch restore seeds it here as a
        // max-raise (never a reset) — every later allocation starts above the
        // restored ids.
        paintMutationLedger.reserveNextMutationId(restored.maxRestoredMutationId + 1);
      }
      // quick-261025-awl (D-02): the Studio launch settle publishes the start
      // frame's owner so the first render already shows the right module.
      applyFrameModuleState(context.startFrame);
    },
  });
  usePhysicsPaintWorkflowIntegration({
    session: {
      // 261027-klx: the narrow watercolor port is the session's engine seam.
      engine: aquarelleEnginePortRef.current,
      canvasSize: { width: canvasWidth, height: canvasHeight }, launchContext, currentFrame,
      setLaunchContext, setApplyStatus, setApplyMessage, setLastError,
      isMutationLocked: isPhysicalMutationLocked,
    },
  });
  physicalEditCoordinatorRouteRef.current = {
    consumeBridgeApplyResult: (detail) => {
      const transition = physicalEditCoordinator.consumeBridgeApplyResult(detail);
      const accepted = physicalEditCoordinator.acceptedOutput.peek();
      try {
        if (transition === 'accepted' && accepted) {
          // Republish the current key's owner in the same accepted transition
          // so the Move gate closes without a navigation.
          applyFrameModuleState(currentFrame);
          // D-17 post-acceptance selection aftermath: group-aware kinds keep
          // the set (move re-anchors to the grabbed key; force-spacing keyIds
          // survive retiming; paste-key-group selects the pasted set with the
          // earliest pasted key as anchor); group delete and every other kind
          // collapse to the accepted selectedKeyId.
          // acceptedAddedKeyIds derives ONLY from the accepted before/after
          // record keyId diff (38-DOWNSTREAM-PARITY — no store/session reads);
          // after.records is appFrame-sorted by resolver contract, so the list
          // is ordered earliest-first with no additional sort.
          const beforeKeyIds = new Set(accepted.before.records.map((record) => record.keyId));
          const acceptedAddedKeyIds = accepted.after.records
            .filter((record) => !beforeKeyIds.has(record.keyId))
            .map((record) => record.keyId);
          const nextSelection = resolvePostAcceptanceRotoStudioSelection({
            selectedLoopClipIds: selectedLoopClipIds.peek(),
            selectedLoopClipId: selectedLoopClipId.peek(),
            operationKind: accepted.operationKind,
            acceptedSelectedKeyId: accepted.after.selectedKeyId,
            keySelection: { selectedKeyIds: selectedKeyIds.peek(), anchorKeyId: selectionAnchorKeyId.peek() },
            currentKeyId: accepted.after.selectedKeyId,
            acceptedAddedKeyIds,
          });
          selectedLoopClipIds.value = nextSelection.selectedLoopClipIds;
          selectedLoopClipId.value = nextSelection.selectedLoopClipId;
          selectedKeyIds.value = nextSelection.keySelection.selectedKeyIds;
          selectionAnchorKeyId.value = nextSelection.keySelection.anchorKeyId;
        }
        if (transition === 'accepted' && accepted) {
          // 43.6-03 D-06/RSET-03: the rail-set aftermath. The pre-command set is
          // recorded keyed by the accepted operationId BEFORE the resolver runs,
          // so undo/redo can restore the exact before/after set (identities are
          // move-stable, so before and after are the same identity list);
          // 'move-rails' keeps the current set, 'delete-rails' clears it (and
          // records an EMPTY after set so redo clears it again — D-06), and
          // every other kind leaves it unchanged (Pitfall 6 — reconcile stays
          // the stale authority). Undo/redo lookups use the ORIGINAL command id
          // from the replay provenance, never the replay command's own id.
          // 43.6-08 (quick 260820-bjw): 'paste' records the AFTER set built from
          // the accepted impact's ordered fresh identities (anchor = first pasted
          // rail), so undo restores the pre-paste set and redo re-selects the
          // pasted set.
          const beforeSet = railSetSelection.peek();
          const pastedSet = accepted.semanticDelta?.kind === 'paste'
            ? buildPastedRailSetFromImpact(accepted.semanticDelta.identities)
            : null;
          // UAT-3: publish the persisted operation-result line. The operation's
          // own selection aftermath (below) must not clobber it — it only lands in
          // the dedicated operationResult slot, cleared by a NEW explicit gesture.
          if (accepted.semanticDelta?.kind === 'paste') {
            const pastedResult = buildRotoRailSetOperationResult(
              accepted.semanticDelta.placementMode === 'duplicate' ? 'Duplicated' : 'Pasted',
              accepted.semanticDelta.identities.map((identity) => ({
                kind: identity.kind,
                firstFrame: identity.firstFrame,
                effectiveEndExclusive: identity.effectiveEndExclusive,
              })),
            );
            if (pastedResult !== null) publishOperationResult(pastedResult);
          } else if (accepted.semanticDelta?.kind === 'delete-rails') {
            const deletedResult = buildRotoRailSetOperationResult(
              'Deleted',
              resolveDeleteOperationIntervals(accepted.semanticDelta.members, accepted.before),
            );
            if (deletedResult !== null) publishOperationResult(deletedResult);
          } else {
            // Any other accepted operation (move/insert/delete-key/undo/redo) is
            // a new operation: it replaces the persisted result (the capsule falls
            // back to its selection echo).
            publishOperationResult(null);
          }
          recordRailSetSnapshot(
            accepted.operationId,
            beforeSet,
            accepted.operationKind === 'delete-rails' ? null : pastedSet ?? beforeSet,
          );
          railSetSelection.value = resolveRailSetPostAcceptance({
            operationKind: accepted.operationKind,
            operationId: accepted.historyProvenance?.historyCommandId ?? accepted.operationId,
            current: railSetSelection.peek(),
          });
          // UAT-4 (Defect 2): the pasted set becomes the ACTIVE selection, so the
          // pre-paste single-rail/key selection signals must clear. Otherwise the
          // original rail stays painted selected alongside the pasted set
          // (selection paint must always equal the selection model), and the live
          // selection no longer matches the recorded replay snapshot.
          if (accepted.operationKind === 'paste' || accepted.operationKind === 'delete-rails') {
            selectedRotoKeyRail.value = null;
            selectedKeyId.value = null;
            selectedKeyIds.value = [];
            selectionAnchorKeyId.value = null;
            selectedLoopClipId.value = null;
            selectedLoopClipIds.value = [];
          }
        }
        const currentLaunch = launchContextRef.current;
        const acceptedSelectedKeyId = accepted?.after.selectedKeyId ?? null;
        const acceptedSelectedAppFrame = accepted?.after.selectedAppFrame ?? null;
        // 261019-mj2 Task 3: a direct-paint auto-key promotes a blank key WHILE
        // the stroke paints on the live canvas. When
        // that promotion is accepted, the accepted key carries NO pixels yet —
        // reloading its baked reference here would race the in-flight stroke and
        // double it on the merge base. Detect the self-promotion so the reload is
        // suppressed and the blank frame is pinned as the repaint/merge base.
        const pendingSelfPromotion = (() => {
          const pending = pendingFirstPaintTargetRef.current;
          if (pending === null) return null;
          if (pending.source !== 'auto-key-paint') return null;
          if (accepted === null || accepted === undefined) return null;
          if (accepted.operationKind !== 'paste-key') return null;
          if (accepted.operationId !== detail?.operationId) return null;
          if (acceptedSelectedAppFrame === null) return null;
          if (pending.launchOperationId !== accepted.after.launchOperationId) return null;
          if (pending.appFrame !== acceptedSelectedAppFrame) return null;
          return pending;
        })();
        const acceptedSelfPromotion = transition === 'accepted' && pendingSelfPromotion !== null;
        const createdSelectedDestination = (accepted?.operationKind === 'paste-key' || accepted?.operationKind === 'paste-key-group')
          && acceptedSelectedKeyId !== null
          && acceptedSelectedAppFrame !== null
          && !accepted.before.records.some((record) => record.keyId === acceptedSelectedKeyId)
          && accepted.after.records.some((record) => record.keyId === acceptedSelectedKeyId && record.appFrame === acceptedSelectedAppFrame);
        if (
          transition === 'accepted'
          && accepted?.operationId === detail?.operationId
          && createdSelectedDestination
          && currentLaunch?.operationId === accepted.after.launchOperationId
          && currentLaunch.layerId === accepted.after.layerId
          && currentLaunch.startFrame === acceptedSelectedAppFrame
        ) {
          if (!acceptedSelfPromotion) {
            // Synchronous (52.1): this reload is also what refreshes the cached
            // repaint base the next stroke's capture merges onto — deferring it
            // stranded the base and forced a full-frame re-encode per stroke.
            // 261027-klx: the app-owned preview base is the reload target.
            loadCachedRotoReferenceFrame(acceptedSelectedAppFrame, previewBasePort);
          } else if (pendingSelfPromotion.blankFrame !== null && acceptedSelectedAppFrame !== null) {
            setCachedRotoRepaintBaseFrame(pendingSelfPromotion.blankFrame);
            cachedRotoRepaintBaseFrameRef.current = pendingSelfPromotion.blankFrame;
            // A cloned base multiplies the opaque transmittance sheet over the
            // previous key's paint; a blank base would multiply over a
            // transparent frame and blank the capture, so it encodes the sheet
            // alone for this whole sheet session — the sheet already
            // accumulates every stroke, so the base must not advance to its
            // own commits.
            aquarelleMergeBaseRef.current = {
              appFrame: acceptedSelectedAppFrame,
              trackId: studioActiveTrackId(),
              base: pendingSelfPromotion.baseKind === 'clone' ? pendingSelfPromotion.blankFrame : null,
            };
          }
        }
        // debug-watercolor-loop-render-split (DEV ONLY): post-settlement display
        // truth. `consumeBridgeApplyResult` above already published the deferred
        // document and ran the reference reconcile, so this sample names the
        // payload the canvas now resolves for the painted frame.
        const splitSampleFrame = acceptedSelectedAppFrame ?? currentLaunch?.startFrame ?? currentFrame;
        captureAquarelleRenderSplitDisplay('bridge-result', splitSampleFrame, {
          transition,
          operationId: accepted?.operationId ?? detail?.operationId ?? null,
          acceptedOperationKind: accepted?.operationKind ?? null,
          acceptedSelectedAppFrame,
          acceptedSelectedKeyId,
          acceptedSelfPromotion,
          createdSelectedDestination,
          currentFrame,
          applyResult: detail === null || detail === undefined
            ? null
            : {
                kind: (detail as { kind?: string }).kind ?? null,
                ok: (detail as { ok?: boolean }).ok ?? null,
                error: (detail as { error?: string }).error ?? null,
                startFrame: (detail as { startFrame?: number }).startFrame ?? null,
                operationKind: (detail as { operationKind?: string }).operationKind ?? null,
                acceptedRevision: (detail as { acceptedRevision?: string | null }).acceptedRevision ?? null,
              },
        });
      } catch (error) {
        // The parent already committed: the aftermath is bookkeeping. Never let
        // it swallow the settlement ack (the finally below releases the lease)
        // or escape into the bridge listener.
        console.error('[PhysicsPaintStudio] physical settlement aftermath failed:', error);
      } finally {
        // The settlement ACK is the LAST settlement statement on EVERY path.
        // It releases the exclusive store lease; a stranded lease keeps
        // physicalMutationAvailable false, which locks the canvas stack
        // (pointer-events: none) while the key already exists.
        if (transition === 'accepted' && accepted && accepted.operationId === detail?.operationId) {
          const released = physicalEditCoordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release');
          if (!released) {
            console.error('[PhysicsPaintStudio] physical settlement ack did not release the lease:', accepted.operationId);
          }
        }
      }
      return transition;
    },
  };
  // 47-03 Task 2: track CRUD handlers the keyboard shortcuts share with the
  // pointer paths (strip '+' button / duplicate icon). Each routes through its
  // store op fail-closed on the layer; refusals publish to the status capsule
  // (47-02 publishStatus channel) so the user sees why the timeline did not
  // change. Newly added / duplicated tracks become active so they are
  // immediately visible in the preview.
  const handleAddTrack = useCallback(() => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    const result = addTrack(layerId);
    // 261101-o2m (CR-01): the switch is Draft-guarded like every one of the
    // six entry points — a dirty Draft settles first or the switch aborts.
    if (result.ok) switchActiveTrack(layerId, result.trackId);
    // 47-03 Task 2: the keyboard shortcut path (Cmd/Ctrl+Shift+N) routes
    // through the same handle — failures must reach the status capsule just
    // like the strip's rename/delete rejections (47-02 publishStatus channel).
    else setApplyMessage(result.error);
  }, [launchContext?.layerId, switchActiveTrack]);
  const handleDuplicateTrack = useCallback((trackId: string) => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    const result = duplicateTrack(layerId, trackId);
    // 261101-o2m (CR-01): same guarded switch.
    if (result.ok) switchActiveTrack(layerId, result.trackId);
    else setApplyMessage(result.error);
  }, [launchContext?.layerId, switchActiveTrack]);
  // 49-06 UAT: the timeline delete path for a selected Background clip — the
  // Delete/Backspace shortcut AND the selected-rail trash button route here.
  // Mirrors the section's dialog-free D-08 delete: call the store op, clear
  // the selection on success so the Track section is reachable again.
  const handleDeleteSelectedBackgroundClip = useCallback(() => {
    const layerId = launchContext?.layerId;
    const clipId = selectedBackgroundClipId.peek();
    if (!layerId || clipId === null) return;
    const result = deleteBackgroundClip(layerId, clipId);
    if (result.ok) {
      // 49-06 UAT: the delete is one unified-ledger undo step (BKG-08, D-08) —
      // Cmd/Ctrl+Z restores the clip by reference, Cmd/Ctrl+Shift+Z re-deletes.
      if (result.descriptor) rotoMoveHistory.recordBackgroundEdit(result.descriptor);
      selectedBackgroundClipId.value = null;
      rightPanelToolTab.value = 'track';
    } else {
      setApplyMessage(result.reason === 'clip-not-found' ? "Couldn't delete the clip." : result.reason);
    }
  }, [launchContext?.layerId]);
  const handlePhysicsPaintKeyDown = usePhysicsPaintStudioKeyboard({
    state: {
      currentFrame,
      isPlaying,
      mutationLocked,
      // 43.4 defect 9: selection-gated real-key cycling activates only when a
      // real key is in the primary selection.
      hasSelectedRotoKey: selectedKeyId.value !== null,
      // 49-06 UAT: a selected Bg rail owns Delete/Backspace (selection-driven).
      hasSelectedBackgroundClip: selectedBackgroundClipId.value !== null,
      // 261008-ryq: a selected sound clip owns Delete/Backspace after the Bg
      // branch (Bg wins when both are selected) — safe: the signal declaration
      // sits above this hook call (TDZ law).
      hasSelectedSoundClip: selectedSoundId.value !== null,
      // 261029-lel: a stable probe, evaluated at keypress — never a peeked
      // boolean (this literal is rebuilt on every Studio render).
      canSelectWater: aquarelleWaterAvailable,
    },
    savedRotoFrames: timelineSavedRotoFrames,
    actions: {
      undo,
      redo,
      // 47-03 Task 2: guarded track CRUD shortcuts — addTrack is the shared
      // pointer-path handler; duplicateTrack reads the ACTIVE track from the
      // document (the shortcut carries no trackId) and reuses the pointer-path
      // handler so both surfaces publish identically.
      addTrack: handleAddTrack,
      duplicateTrack: () => {
        const layerId = launchContext?.layerId;
        const trackId = layerId ? getEfxPaintDocument(layerId)?.activeTrackId : undefined;
        if (layerId && trackId) handleDuplicateTrack(trackId);
      },
      selectAdjacentRotoKey: (direction) => {
        const layerId = launchContext?.layerId;
        const currentKeyId = selectedKeyId.peek();
        if (!layerId || currentKeyId === null) return;
        const currentRecord = physicPaintStore.getRotoRealKeyRecord(layerId, studioActiveTrackId(), currentKeyId);
        if (!currentRecord) return;
        const adjacent = findAdjacentRealKeyFrame(
          physicPaintStore.getRotoRealKeyRecords(layerId, studioActiveTrackId()).map((record) => record.appFrame),
          currentRecord.appFrame,
          direction,
        );
        if (adjacent !== null) void requestRotoFrameNavigation(adjacent);
      },
      copyRotoKey: copyRotoFrame,
      cutRotoKey: cutRotoFrame,
      pasteRotoKey: pasteRotoFrame,
      swapFgBg: () => {
        paintStore.swapFgBg();
        handleManualColorChanged(paintStore.foregroundColor.peek());
      },
      selectAquarelleTool: handleSelectAquarelleTool,
      toggleAquarellePicker: handleToggleAquarellePicker,
      // 2026-12-28 UAT round 4: bare R cycles the paint colour mode.
      cycleColorMode: handleCycleColorMode,
      // 61-08 (D-05): bare V toggles the vector pen — the same module action
      // the rail button calls, so the two surfaces can never disagree.
      toggleVectorPen: vectorPathSession.toggleVectorPen,
      toggleAquarelleSelect: handleToggleAquarelleSelect,
      toggleSelectAllAquarelleStrokes: handleToggleSelectAllAquarelleStrokes,
      cycleAquarelleSelectFilter: handleCycleAquarelleSelectFilter,
      dryAquarelleSheet: () => {
        if (staticControlsLocked) return;
        if (operationInFlight.peek()) return;
        emitAquarelleDry(aquarelleRecordClock());
      },
      // 261116: bare S — the same session flag the top-bar pulse-dot switch
      // drives; orthogonal to mutation/apply locks, so no lock gate here.
      toggleAquarelleScriptRecording: () => {
        setAquarelleScriptRecordingEnabled(!aquarelleScriptRecordingEnabled.peek());
      },
      clearAquarelleFrame: () => {
        if (staticControlsLocked) return;
        openClearConfirm();
      },
      rebakeAquarelleScript: () => { void handleRebakeScript(); },
      resetFgBg: () => {
        paintStore.resetFgBg();
        handleManualColorChanged(paintStore.foregroundColor.peek());
      },
      deleteRotoKey: rotoPhysicalActions.deleteRotoFrame,
      // 261023-g4p: both modules share ONE consume law (registered port
      // active + a selected stroke). The helpers read `.peek()` only, so the
      // Studio render body never subscribes the edition signals; false
      // everywhere else so the key/clip branches keep their bindings.
      deleteSelectedAquarelleStroke: () => deleteSelectedScriptStroke(),
      // 49-06 UAT: a selected Bg clip owns Delete/Backspace (selection-driven).
      deleteBackgroundClip: handleDeleteSelectedBackgroundClip,
      // 261008-ryq: one-shot keyboard removal of the selected sound clip —
      // MUST stay an arrow (audioModalController is declared further down and
      // is only touched at keydown time).
      removeSelectedSound: () => audioModalController.removeSelected(),
      selectAllRotoKeys,
      disarmPushTool,
      // 43.6-06 (D-04): the solo disarm layer sits between the push disarm
      // layer and selection collapse in the Escape chain.
      disarmSolo,
      // 50-05 (Task 3, D-13): Escape re-locks the reference transform from
      // anywhere in reference-transform mode. Returns true ONLY when the
      // transform was actually unlocked (one Escape handles at most one layer).
      relockReferenceTransform: () => {
        const layerId = launchContext?.layerId;
        if (!layerId) return false;
        const document = getEfxPaintDocument(layerId);
        const track = document?.photoReference;
        if (!track || track.transformLocked) return false;
        setPhotoReferenceTransformLocked(layerId, true);
        return true;
      },
      // 260922-rd4: Escape re-locks the BACKGROUND transform — chained AFTER
      // the reference relock so one Escape still consumes at most one layer
      // (Pitfall 2). Returns true ONLY when the background was actually
      // unlocked.
      relockBackgroundTransform: () => {
        const layerId = launchContext?.layerId;
        if (!layerId) return false;
        const document = getEfxPaintDocument(layerId);
        if (!document || document.background.transformLocked) return false;
        setBackgroundTransformLocked(layerId, true);
        return true;
      },
      collapseRotoSelection: () => {
        // 43.6 D-04: the rail-set is the top selection layer — one Escape
        // collapses the set without touching the key selection (Pitfall 2).
        // Chain order (43.5 one-Escape-one-layer): popover dismiss, push
        // disarm, solo disarm, set collapse, key-selection collapse. The Solo
        // layer itself lives in the keyboard dispatcher (261022-mne): a
        // pointer-driven collapse here must not end the session arm.
        if (railSetSelection.value !== null) {
          railSetSelection.value = null;
          return;
        }
        // D-02: collapse only an active multi-selection; a single-key
        // selection is already collapsed and stays untouched.
        if (selectedKeyIds.value.length <= 1) return;
        const next = collapseRotoKeySelection(selectedKeyId.peek());
        selectedKeyIds.value = next.selectedKeyIds;
        selectionAnchorKeyId.value = next.anchorKeyId;
      },
      toggleShortcuts: () => setShortcutsVisible((visible) => !visible),
      toggleRotoPlayback: handleToggleRotoPlayback,
      navigateRotoFrame: (frame) => { void requestRotoFrameNavigation(frame); },
      toggleOnion: () => setOnion((current) => ({ ...current, enabled: !current.enabled })),
      adjustOnionCount: (delta) => setOnion((current) => ({ ...current, count: clampOnionCount(current.count + delta) })),
    },
  });
  // 38.1 D-08 link 3: onion projection behind structural memoization — the
  // dependency array enumerates exactly its real inputs, so the projection
  // re-runs on every genuine input change (including currentFrame) but stops
  // re-running on unrelated Studio renders. What it computes is unchanged.
  const rotoOnionPreviewFrames = rotoPreviewFramesRef.current;
  const rotoOnionDirtyFrames = dirtyRotoFramesRef.current;
  // studio-onion-skinning: render sources resolve on the LIVE active track
  // (activeTrackIdForReads, a memo key) — the same authority rotoKeyRecords
  // reads. The launch snapshot's trackIdOfLaunch froze the seam at the
  // launch-time track, so after an in-Studio track switch (row click / add /
  // duplicate) every candidate failed the keyId match in rotoOnionPreview and
  // the projection dropped to []. Same rule as navigation (47 close-out: live
  // active track, never the launch snapshot).
  const onionPreviewFrames = useMemo(() => projectRotoOnionPreviewFrames({
    currentFrame,
    isPlaying,
    onion,
    realKeyRecords: rotoKeyRecords,
    getRenderSource: (appFrame) => launchContext ? physicPaintStore.getRotoPhysicalRenderSource(launchContext.layerId, activeTrackIdForReads, appFrame) : null,
    previewFrames: rotoOnionPreviewFrames,
    dirtyFrames: rotoOnionDirtyFrames,
  }), [currentFrame, isPlaying, onion, rotoKeyRecords, activeTrackIdForReads, launchContext, rotoOnionPreviewFrames, rotoOnionDirtyFrames]);
  const rotoCachedPlaybackAvailable = selectRotoPlaybackAvailable({
    workflowMode,
    hasLaunchContext: Boolean(launchContext),
    frames: rotoCachedPlaybackAvailableFrames,
  });
  const requestRotoFrameNavigationRef = useRef(requestRotoFrameNavigation);
  requestRotoFrameNavigationRef.current = requestRotoFrameNavigation;
  const rotoKeyRecordsRef = useRef(rotoKeyRecords);
  rotoKeyRecordsRef.current = rotoKeyRecords;
  // 260911-s1j: the Tools popover's mode dropdown writes every track's
  // physical interpolation state (each track's own enabled flag preserved)
  // through the same direct store op the per-row blend button uses; the old
  // active-track coordinator path and the popover's on/off toggle are retired
  // (the row button owns on/off). 260911-s1j follow-up: the dropdown itself is
  // REMOVED from the Tools popover (mode fixed on Frame duplicate — the store
  // coerces every blend state to duplicate); this handler and its wiring stay
  // retained for the re-introduction.
  const handleRotoInterpolationModeChange = useCallback((mode: PhysicPaintRotoInterpolationState['mode']) => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    if (physicalEditCoordinator.pendingOperationId.value !== null) return;
    const document = getEfxPaintDocument(layerId);
    if (!document) return;
    for (const track of document.tracks) {
      const current = physicPaintStore.getRotoPhysicalInterpolationState(layerId, track.id);
      if (current.mode === mode) continue;
      physicPaintStore.setRotoPhysicalInterpolationState(layerId, track.id, { enabled: current.enabled, mode });
    }
  }, [launchContext?.layerId]);
  const handleSelectRotoSpacingProxy = useCallback((
    proxy: PhysicsPaintRotoSpacingProxy,
    gesture: PhysicsPaintRotoSpacingSelectionGesture,
  ) => {
    publishOperationResult(null);
    selectedRotoKeyRail.value = null;
    // 43.6 D-04: spacing selection is a key selection — it clears the set.
    railSetSelection.value = null;
    clearRotoLoopSelection();
    const current = rotoSpacingSelection.peek();
    const next = gesture === 'toggle'
      ? togglePhysicsPaintRotoSpacingProxy(current, proxy)
      : gesture === 'range'
        ? extendPhysicsPaintRotoSpacingProxyRange(current, proxy)
        : selectPhysicsPaintRotoSpacingProxyPlain(current, proxy);
    rotoSpacingSelection.value = next;
    selectedKeyIds.value = next?.selectedSourceKeyIds ?? [];
    selectionAnchorKeyId.value = next
      ? next.sourceKeyIds[next.anchorSourceIndex] ?? null
      : null;
  }, [clearRotoLoopSelection, publishOperationResult]);
  const handleClearRotoSpacingSelection = useCallback(() => {
    publishOperationResult(null);
    rotoSpacingSelection.value = null;
  }, [publishOperationResult]);
  const handleClearRotoKeySelection = useCallback(() => {
    publishOperationResult(null);
    selectedKeyIds.value = [];
    selectionAnchorKeyId.value = null;
    clearRotoLoopSelection();
  }, [clearRotoLoopSelection, publishOperationResult]);
  const handleToggleRotoKeySelection = useCallback((keyId: string) => {
    publishOperationResult(null);
    selectedRotoKeyRail.value = null;
    clearRotoLoopSelection();
    const result = toggleRotoKeySelection(
      { selectedKeyIds: selectedKeyIds.peek(), anchorKeyId: selectionAnchorKeyId.peek() },
      rotoKeyRecordsRef.current.map((record) => record.keyId),
      keyId,
      selectedKeyId.peek(),
    );
    selectedKeyIds.value = result.state.selectedKeyIds;
    selectionAnchorKeyId.value = result.state.anchorKeyId;
    selectedKeyId.value = result.currentKeyId;
  }, [clearRotoLoopSelection, publishOperationResult]);
  const handleCollapseRotoSelectionToKey = useCallback((keyId: string) => {
    publishOperationResult(null);
    selectedRotoKeyRail.value = null;
    clearRotoLoopSelection();
    const next = collapseRotoKeySelection(keyId);
    selectedKeyIds.value = next.selectedKeyIds;
    selectionAnchorKeyId.value = next.anchorKeyId;
  }, [clearRotoLoopSelection, publishOperationResult]);
  const handleExtendRotoKeySelection = useCallback((keyId: string) => {
    publishOperationResult(null);
    selectedRotoKeyRail.value = null;
    clearRotoLoopSelection();
    const result = extendRotoKeySelectionRange(
      { selectedKeyIds: selectedKeyIds.peek(), anchorKeyId: selectionAnchorKeyId.peek() ?? selectedKeyId.peek() },
      rotoKeyRecordsRef.current.map((record) => record.keyId),
      keyId,
    );
    selectedKeyIds.value = result.state.selectedKeyIds;
    selectionAnchorKeyId.value = result.state.anchorKeyId;
    if (result.currentKeyId !== null) selectedKeyId.value = result.currentKeyId;
  }, [clearRotoLoopSelection, publishOperationResult]);
  const handleRotoGroupDragRejected = useCallback((reason: string, detail: string) => {
    setApplyMessage(reason);
    console.error('[PhysicsPaintStudio] physical edit:', detail);
  }, []);
  const handleRotoKeyRailDragRejected = useCallback((reason?: string, detail?: string) => {
    const message = reason ?? 'Key Rail move unavailable.';
    setApplyMessage(message);
    console.error('[PhysicsPaintStudio] physical edit:', detail ?? message);
  }, []);
  const handleRotoPushDragRejected = useCallback((reason?: string, detail?: string) => {
    const message = reason ?? 'Push unavailable.';
    setApplyMessage(message);
    console.error('[PhysicsPaintStudio] physical edit:', detail ?? message);
  }, []);
  const handleRotoRailSetMoveRejected = useCallback((reason?: string, detail?: string) => {
    const message = reason ?? 'Rail set move unavailable.';
    setApplyMessage(message);
    console.error('[PhysicsPaintStudio] physical edit:', detail ?? message);
  }, []);
  const rotoCachedScrub = rotoCachedPlayback.scrub;
  const handleNavigateToSyncedFrame = useCallback((frame: number) => {
    // G-52-9 scrub drag-gate: while the ruler scrub gesture is armed, a seek
    // moves ONLY the playhead feed (the strip's playhead bar leaf) plus the
    // audible scrub snippet. The flush, canvas repaint, startFrame propagation
    // (the full-Studio render), selection reseed, and the main-window frame
    // sync all wait for the release settle in onScrubEnd — a mid-drag seek
    // never re-renders the Studio/strip and never touches the main timeline.
    if (scrubActiveRef.current) {
      rotoScrubFrameSignal.value = frame;
      rotoCachedScrub(frame);
      // Realtime image preview: paint the cached frame for the scrubbed cell
      // WITHOUT the save-before-leave flush (that stays on the release settle).
      // The pointer-down seek already snapshotted + flushed the origin frame's
      // paint, so this clear cannot drop it.
      loadCachedRotoReferenceFrame(frame, previewBasePort);
      return;
    }
    // Non-scrub navigation clears any settled scrub feed left sticky while the
    // release-settle propagation caught up (see the startFrame effect below).
    if (rotoScrubFrameSignal.peek() !== null) rotoScrubFrameSignal.value = null;
    publishOperationResult(null);
    // I-09 belt: a refused navigation is never silent. The old `void request…`
    // dropped a resolved `false` from prepareNavigation's busy/activeApply
    // gate, so every click looked dead with no console error.
    void requestRotoFrameNavigationRef.current(frame).then((navigated) => {
      if (!navigated) {
        setApplyMessage('Frame change is busy — try again.');
      }
    });
  }, [publishOperationResult, rotoCachedScrub, rotoScrubFrameSignal, loadCachedRotoReferenceFrame, previewBasePort]);
  navigateToAppFrameRef.current = handleNavigateToSyncedFrame;
  // 47 close-out: ONE-click cross-track selection. Clicking a frame/key cell
  // or a rail on a NON-active row activates the track and selects the target
  // in the SAME click. The selection is applied SYNCHRONOUSLY in the click
  // handler — the deferred seam effect ran after the paint, so the first
  // click's selection was never visible (the 2-click bug). The ref guard
  // keeps the track-switch reset effect from reseeding over it.
  const handleSelectTrackFrame = useCallback((trackId: string, frame: number) => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    // studio-realm-divergence probe: which route armed the cross-track guard,
    // and did it actually change the active track (a same-track arm is never
    // consumed until a LATER switch's display-state change).
    // 261101-o2m (CR-01): the switch is Draft-guarded — a dirty Draft settles
    // first and a refusal aborts the whole click (fail closed), so the commit
    // effect can never capture/reset the frozen sheet. The clean path stays
    // synchronous inside the same tick.
    switchActiveTrack(layerId, trackId, () => {
      crossTrackSelectionPendingRef.current = true;
      handleNavigateToSyncedFrame(frame);
      railSetSelection.value = null;
      clearRotoLoopSelection();
      selectedRotoKeyRail.value = null;
      rotoSpacingSelection.value = null;
      const key = physicPaintStore.getRotoRealKeyRecordByAppFrame(layerId, trackId, frame);
      selectedKeyId.value = key?.keyId ?? null;
      selectedKeyIds.value = key ? [key.keyId] : [];
      selectionAnchorKeyId.value = key?.keyId ?? null;
      physicPaintStore.setRotoPhysicalSelection(layerId, trackId, key?.keyId ?? null, frame);
    });
  }, [clearRotoLoopSelection, handleNavigateToSyncedFrame, launchContext?.layerId, railSetSelection, rotoSpacingSelection, selectedKeyIds, selectedKeyId, selectedRotoKeyRail, selectionAnchorKeyId, switchActiveTrack]);
  const handleSelectTrackRail = useCallback((trackId: string, rail: TrackRowRailSelection) => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    // 261101-o2m (CR-01): Draft-guarded switch — the rail selection (and the
    // whole click) is refused when the recompute refuses.
    switchActiveTrack(layerId, trackId, () => {
      crossTrackSelectionPendingRef.current = true;
      if (rail.kind === 'key') {
        handleSelectRotoKeyRail({ firstKeyId: rail.firstKeyId, keyIds: rail.keyIds }, 'plain');
        return;
      }
      // Loop rail: apply the plain single-rail selection directly. The canonical
      // handler validates the loopId against the ACTIVE track's loop clips, but
      // the click just switched the track — the loopId comes from this row's own
      // loop line, so it is guaranteed present on the newly active track.
      railSetSelection.value = null;
      selectedRotoKeyRail.value = null;
      selectedKeyId.value = null;
      selectedKeyIds.value = [];
      selectionAnchorKeyId.value = null;
      rotoSpacingSelection.value = null;
      if (launchContext) {
        physicPaintStore.setRotoPhysicalSelection(launchContext.layerId, trackId, null, currentFrame);
      }
      selectedLoopClipIds.value = [rail.loopId];
      loopSelectionAnchorId.value = rail.loopId;
      selectedLoopClipId.value = rail.loopId;
    });
  }, [clearRotoLoopSelection, handleSelectRotoKeyRail, launchContext?.layerId, loopSelectionAnchorId, railSetSelection, rotoSpacingSelection, selectedKeyIds, selectedKeyId, selectedLoopClipId, selectedLoopClipIds, selectedRotoKeyRail, selectionAnchorKeyId, switchActiveTrack]);
  const navigateLinkedGroup = useCallback((targetIndex: number) => {
    if (targetIndex < 0 || targetIndex >= linkedRotoGroups.length) return;
    const target = linkedRotoGroups[targetIndex];
    if (!target) return;
    handleSelectRotoLoopClip(target.loopId);
    activeLinkedLoopClipId.value = target.loopId;
    handleNavigateToSyncedFrame(target.placementStart);
  }, [handleNavigateToSyncedFrame, handleSelectRotoLoopClip, linkedRotoGroups]);
  const handlePreviousLinkedGroup = useCallback(() => {
    navigateLinkedGroup(effectiveLinkedGroupIndex - 1);
  }, [effectiveLinkedGroupIndex, navigateLinkedGroup]);
  const handleNextLinkedGroup = useCallback(() => {
    navigateLinkedGroup(effectiveLinkedGroupIndex + 1);
  }, [effectiveLinkedGroupIndex, navigateLinkedGroup]);
  const handleGoToLinkedGroup = useCallback(() => {
    navigateLinkedGroup(effectiveLinkedGroupIndex);
  }, [effectiveLinkedGroupIndex, navigateLinkedGroup]);
  const rotoNavigationActions = rotoNavigation.createNavigationActions({
    currentFrame,
    framesToApply: 1,
    savedFrames: timelineSavedRotoFrames,
    playFrames: [],
  });
  const rotoNavigationActionsRef = useRef(rotoNavigationActions);
  rotoNavigationActionsRef.current = rotoNavigationActions;
  const handleGoToFirstFrame = useCallback(() => { publishOperationResult(null); rotoNavigationActionsRef.current.goToFirstFrame(); }, [publishOperationResult]);
  const handleGoToPreviousFrame = useCallback(() => { publishOperationResult(null); rotoNavigationActionsRef.current.goToPreviousFrame(); }, [publishOperationResult]);
  const handleGoToNextFrame = useCallback(() => { publishOperationResult(null); rotoNavigationActionsRef.current.goToNextFrame(); }, [publishOperationResult]);
  const handleGoToLastFrame = useCallback(() => { publishOperationResult(null); rotoNavigationActionsRef.current.goToLastFrame(); }, [publishOperationResult]);
  // Script Motion (D-04): deform/position remain a separate store/controller
  // contract, never merged into interpolation enabled state.
  // 38-11: stable identity via launchContextRef — launchContext identity
  // changes on every navigation while the live values read are identical.
  const updatePanelMotion = useCallback((motion: { strokeDeformation: number; strokePosition: number; strokeRotation: number; strokeScale: number }) => {
    const launch = launchContextRef.current;
    if (!launch) return;
    const current = physicPaintStore.getRotoInterpolationSettings(launch.layerId, studioActiveTrackId());
    physicPaintStore.setRotoInterpolationSettings(launch.layerId, studioActiveTrackId(), { ...current, deform: motion.strokeDeformation, position: motion.strokePosition, rotation: motion.strokeRotation, scale: motion.strokeScale });
  }, []);
  const layout = layoutPropsMemo.resolve([rightPanelCollapsed, handlePhysicsPaintKeyDown, handleSetRightPanelCollapsed], () => ({
    rightPanelCollapsed,
    onKeyDown: handlePhysicsPaintKeyDown,
    onSetRightPanelCollapsed: handleSetRightPanelCollapsed,
  }));
  // 261018-f15 C2 / 261027-klx: the Brush size write-through router — the top
  // bar and the Paint-tab control both write the aquarelle param.
  const handleBrushSizeChange = useCallback((value: number) => {
    setAquarelleParam('size', value);
  }, []);
  const topBar = topBarPropsMemo.resolve([settings.size, settings.opacity, readyToApply, staticControlsLocked, handleBrushSizeChange, watercolorMoveAvailable, historyAvailability, undo, redo, rebakeScriptAvailable, handleRebakeScript, aquarelleSolidTuning.value, launchContext?.layerId], () => ({
    brushSize: settings.size,
    opacity: settings.opacity,
    ready: readyToApply,
    disabled: staticControlsLocked,
    // UI checklist row 3: one shared Size slider. In Water color mode the
    // top-bar Brush size drives aquarelleParams.size; in Brush mode it stays
    // on settings.size.
    onBrushSizeChange: handleBrushSizeChange,
    // 2026-11-27 (artist's live ruling): Pigment left the top bar — the bar's
    // own Pickup / Opacity sliders write the aquarelle params directly.
    // 261029-eur: the Eraser Edit switch's enable gate (current edit frame).
    // Signal object passed by IDENTITY — the top-bar leaf reads `.value`.
    moveAvailable: watercolorMoveAvailable,
    // quick-261112: Undo/Redo and re-render left the rail for the top-bar
    // action cluster. Same handlers, same narrow availability subscribers.
    historyAvailability,
    onUndo: undo,
    onRedo: redo,
    rebakeAvailable: rebakeScriptAvailable,
    onRebakeScript: () => { void handleRebakeScript(); },
    // quick 261221-lqu (direct-drag revision): the Solid Tuning trio — the
    // top-bar dual-band Pressure size band reads the same bag and writes
    // through the same document writer the right panel's sampler rows use
    // (the Render tab's Pressure size row moved into the brush size control).
    solidTuning: aquarelleSolidTuning.value,
    onSolidTuningChange: handleDocumentSolidTuningChange,
    onSolidTuningCommit: handleDocumentSolidTuningCommit,
  }));
  // 261107 UAT: the left-rail Motion boundaries tool. Turning it ON deploys
  // the selected rail's motion block and re-selects the last animated
  // property (animate mode). Turning it OFF only leaves animate mode — the
  // lane stays deployed and the paint tool is untouched, so painting with the
  // lanes open is the normal path.
  const handleToggleMotionBoundaries = useCallback(() => {
    if (railMotionSelectedChannel.peek() !== null) {
      exitRailMotionEditing();
      return;
    }
    const launch = launchContextRef.current;
    if (!launch) {
      publishOperationResult('Open a layer in Studio first.');
      return;
    }
    const liveTrackId = getEfxPaintDocument(launch.layerId)?.activeTrackId ?? trackIdOfLaunch(launch);
    const facts = readTrackRailMotionFacts(launch.layerId, liveTrackId);
    const keyRailSelection = selectedRotoKeyRail.peek();
    const loopSelection = selectedLoopClipId.peek();
    const identity: RailSetIdentity | null = keyRailSelection !== null
      ? { kind: 'key-rail', firstKeyId: keyRailSelection.firstKeyId }
      : loopSelection !== null
        ? { kind: 'loop', loopId: loopSelection }
        : resolveRailIdentityForSelectedKey(selectedKeyId.peek(), rotoLoopClips, keyRailSegments)
          ?? railMotionExpandedSelection.peek();
    if (identity === null) {
      publishOperationResult('Select a rail first.');
      return;
    }
    const railId = resolveSelectedRailMotionId(facts.views, identity);
    const record = resolveMotionRecordForRail(facts.records, railId);
    if (record === null) {
      publishOperationResult('This rail has no Motion channels. Add one from Animate.');
      return;
    }
    openRailMotionExpansion(identity, railId);
    const presence = resolveMotionChannelPresence(record.channels);
    const lastChannel = railMotionLastSelectedChannel.peek();
    const channel = lastChannel !== null && presence[lastChannel]
      ? lastChannel
      : (RAIL_MOTION_DISPLAY_LANE_ORDER.find((laneId) => presence[laneId]) ?? null);
    if (channel === null) {
      publishOperationResult('This rail has no Motion keys.');
      return;
    }
    // 261107 UAT: the rail shows ONE active surface — entering animate mode
    // retires Select and the picker instead of lighting a second tool.
    setAquarelleSelectMode(false);
    disarmAquarellePicker();
    selectRailMotionChannel(channel);
  }, [
    keyRailSegments,
    publishOperationResult,
    rotoLoopClips,
    selectedKeyId,
    selectedLoopClipId,
    selectedRotoKeyRail,
  ]);
  // 261230-7c0: the tools-rail FG swatch owns the Auto-color menu trigger, so
  // the photo-source flag and the follow-opacity percent hoist above the tool
  // rail bundle (they no longer ride the Studio view).
  // quick 261230-rcz: the Auto-color Photo source availability mirrors the
  // Photo spray availability — a painted placement OR a frame-resolved Photo
  // Reference. The memo deps below already carry `autoColorPhotoAvailable`,
  // and the render body already voids `efxPaintVersion.value` +
  // `aquarelleStrokesRevision.value`, so reference edits re-render the Studio
  // and re-evaluate this line. Without a photo source the menu greys Photo
  // out and Canvas reads as the default.
  const autoColorPhotoAvailable = autoColorPhotoSourceAvailable(currentFrame, launchContext?.layerId, projectCanvasWidth);
  // quick 261228-qv5: the compositing opacity percent shown by the Auto-color
  // Photo opacity row while following — the resolved reference placement
  // first, else the last recorded placement, else null. The two void reads
  // register the subscriptions (reference edits + recorded photo placements).
  const photoRevealFollowOpacity = (() => {
    void efxPaintVersion.value;
    void aquarelleStrokesRevision.value;
    return photoRevealFollowOpacityPercent(
      launchContext ? resolvePhotoReferencePlacementAt(launchContext.layerId, currentFrame, projectCanvasWidth) : null,
      getRecordedAquarellePhotoEvents(),
    );
  })();
  // 38-11: the tool rail props assemble behind the identity memo — the
  // single-line deps array below enumerates exactly the values the build
  // references (38.1 onion-projection idiom); it contains no frame-derived
  // input, so a startFrame-only Studio render returns the cached object and
  // the memo-wrapped rail skips its render. Signal objects pass through by
  // identity (never .value-cached), so signal-driven updates keep flowing.
  // 261210-p1l: the hook's stable cursor-free Motion boundaries gate rides
  // the memo by identity; the rail leaf reads .value — this body never does.
  // 261230-7c0: the tools-rail swatch's Auto-color seams (manual-colour
  // wrapper, photo-source flag, follow-opacity percent, operation-in-flight
  // latch) ride this bundle too; the latch passes by identity.
  const toolRail = toolRailPropsMemo.resolve([staticControlsLocked, clearActiveSource, watercolorMoveAvailable, rotoTimelineActions.motionBoundariesAvailable, handleManualColorChanged, autoColorPhotoAvailable, photoRevealFollowOpacity, operationInFlight, handleToggleMotionBoundaries], () => ({
    selectAvailable: watercolorMoveAvailable,
    motionBoundariesAvailable: rotoTimelineActions.motionBoundariesAvailable,
    disabled: staticControlsLocked,
    onClearFrame: clearActiveSource,
    onManualColorChange: handleManualColorChanged,
    photoSourceAvailable: autoColorPhotoAvailable,
    photoRevealFollowOpacity,
    operationInFlight,
    onToggleMotionBoundaries: handleToggleMotionBoundaries,
  }));
  // 38-11: the right panel props assemble behind the identity memo — the
  // single-line deps array below enumerates exactly the values the build
  // references (38.1 onion-projection idiom); it contains no frame-derived
  // input, so a startFrame-only Studio render returns the cached object and
  // the memo-wrapped panel skips its render. playWiggle reads through the
  // memoized rotoLegacyInterpolationSettings (WR-02, b74ac80a) — never a
  // fresh per-render getRotoInterpolationSettings clone. Signal-backed
  // controllers pass through by identity so their signal subscriptions
  // (ScriptsPanel rows/busy/selection) keep flowing independent of the memo.
  // 49-06 (S5): the Background Clip section ports are identity-stable — the
  // store ops and the imageStore resolver never change, so the ref is created
  // once and the memo deps only need the selection signal (a rail click flips
  // the section through the 38-11 signal-bypasses-memo subscription).
  const backgroundClipSectionPortsRef = useRef({
    getDocument: (layerId: string) => getEfxPaintDocument(layerId) ?? undefined,
    setRepeat: (layerId: string, clipId: string, repeat: FrameLoopClipRepeat) => setBackgroundClipRepeat(layerId, clipId, repeat),
    // 49-06 (UAT round 9): the resize % control — contain-fit scale percentages.
    setScale: (layerId: string, clipId: string, scale: FrameLoopClipScale) => setBackgroundClipScale(layerId, clipId, scale),
    // 260922-rd4: the background transform lock — unlocking LOCKS the photo
    // reference (mutual exclusion: only one handle set active).
    setTransformLocked: (layerId: string, locked: boolean) => {
      const result = setBackgroundTransformLocked(layerId, locked);
      if (result.ok && !locked) setPhotoReferenceTransformLocked(layerId, true);
      return result;
    },
    deleteClip: (layerId: string, clipId: string) => {
      // 49-06 UAT: the sidebar trash delete rides the same unified-ledger
      // undo step as the Delete/Backspace shortcut (BKG-08, D-08).
      const result = deleteBackgroundClip(layerId, clipId);
      if (result.ok && result.descriptor) rotoMoveHistory.recordBackgroundEdit(result.descriptor);
      return result;
    },
    // 49-06 (UAT round 7): Replace opens the picker targeting the selected clip.
    replaceSource: (_layerId: string, clipId: string) => {
      backgroundReplaceTargetClipId.value = clipId;
      void backgroundPicker.openPicker();
    },
    resolveFilename: (sourceRef: string) => imageStore.getById(sourceRef)?.original_path,
  });
  // 261008-ryq Task 1: the sidebar Audio-tab ports (audioSectionPortsRef —
  // backgroundClipSectionPortsRef precedent). The controller instance is
  // rebuilt every render (fresh audios/selection facts), so `getController`
  // resolves it through a ref: the ports object keeps ONE identity for the
  // rightPanel memo while the arrow always yields the LATEST controller at
  // child-render time. The other members are lazy arrows too — they only run
  // on a row click / Import press, never inside the memo factory (the
  // controller, picker and reveal handlers are declared further down).
  const audioModalControllerRef = useRef<PhysicsPaintAudioController | null>(null);
  const audioSectionPortsRef = useRef<AudioSectionPorts>({
    getController: () => audioModalControllerRef.current!,
    onSelectClip: (clipId: string) => {
      // Row click does all three effects IN the handler (never a deferred
      // effect): select + reveal + open the modal on that clip.
      const controller = audioModalControllerRef.current;
      const clip = controller?.audios.find((entry) => entry.id === clipId);
      if (!controller || !clip) return;
      controller.disarmRemove();
      selectedSoundId.value = clip.id;
      revealSoundClip(clip);
      openAudioModal(clip.id);
    },
    onImportRequest: (mode: 'append' | 'replace') => {
      audioImportMode.value = mode;
      void audioPicker.openPicker();
    },
  });
  // 50-UAT (modal redesign): the Photo Reference dialog ports are identity-
  // stable — the store ops and the imageStore resolver never change, so the ref
  // is created once and the dialog memo deps stay small (the dialog re-resolves
  // through efxPaintVersion on every document mutation).
  const photoReferenceSectionPortsRef = useRef({
    getDocument: (layerId: string) => getEfxPaintDocument(layerId) ?? undefined,
    setOpacity: (layerId: string, opacity: number) => setPhotoReferenceOpacity(layerId, opacity),
    // 260922-rd4 MUTUAL EXCLUSION: unlocking the reference LOCKS the
    // background at this unlock port (never deep in the component).
    setTransformLocked: (layerId: string, locked: boolean) => {
      const result = setPhotoReferenceTransformLocked(layerId, locked);
      if (result.ok && !locked) setBackgroundTransformLocked(layerId, true);
      return result;
    },
    setVisible: (layerId: string, visible: boolean) => setPhotoReferenceVisible(layerId, visible),
    setTransform: (layerId: string, transform: PhotoReferenceTransform) => setPhotoReferenceTransform(layerId, transform),
    setBlendMode: (layerId: string, blendMode: BlendMode) => setPhotoReferenceBlendMode(layerId, blendMode),
    setReliefDepth: (layerId: string, reliefDepth: number) => setPhotoReferenceReliefDepth(layerId, reliefDepth),
    // 67-UAT-2 colour grade — same display-preference class as opacity/blend.
    setHue: (layerId: string, hue: number) => setPhotoReferenceHue(layerId, hue),
    setSaturation: (layerId: string, saturation: number) => setPhotoReferenceSaturation(layerId, saturation),
    setContrast: (layerId: string, contrast: number) => setPhotoReferenceContrast(layerId, contrast),
    setExposure: (layerId: string, exposure: number) => setPhotoReferenceExposure(layerId, exposure),
    clearReference: (layerId: string) => {
      const result = clearPhotoReference(layerId);
      if (result.ok && result.descriptor) rotoMoveHistory.recordBackgroundEdit(result.descriptor);
      return result;
    },
    resolveFilename: (sourceRef: string) => imageStore.getById(sourceRef)?.original_path,
  });
  // quick-261023-ors: the Memory-tab frame + ports. The frame rides a signal so
  // the tab marks the current row without adding `currentFrame` to the
  // right-panel memo deps (38-11 law); the write happens in an effect, never in
  // the render body.
  const memoryFrame = useSignal(0);
  useEffect(() => {
    memoryFrame.value = currentFrame;
  }, [currentFrame, memoryFrame]);
  // quick-261023-ors UAT: clear-all always targets the ACTIVE track (the
  // stores are track-scoped), so its name is always available. A selected key
  // rail additionally offers a range purge over that rail's key frames.
  // Loop Clip rails are derived and carry no key scripts, so they never
  // produce a range action.
  const memoryRailContext = useSignal<StudioScriptMemoryRailContext | null>(null);
  useEffect(() => {
    const layerId = launchContextRef.current?.layerId;
    const document = layerId ? getEfxPaintDocument(layerId) : undefined;
    const activeTrack = document?.tracks.find((track) => track.id === document.activeTrackId);
    if (!activeTrack) {
      memoryRailContext.value = null;
      return;
    }
    const selection = selectedRotoKeyRail.value;
    let keyRail: StudioScriptMemoryKeyRail | null = null;
    if (selection && layerId) {
      const frameById = new Map(
        physicPaintStore
          .getRotoRealKeyRecords(layerId, activeTrack.id)
          .map((record) => [record.keyId, record.appFrame]),
      );
      const frames = [
        ...new Set(
          selection.keyIds
            .map((keyId) => frameById.get(keyId))
            .filter((frame): frame is number => typeof frame === 'number' && Number.isFinite(frame)),
        ),
      ].sort((left, right) => left - right);
      if (frames.length > 0) {
        keyRail = {
          frames,
          startFrame: frames[0]!,
          endFrame: frames[frames.length - 1]!,
        };
      }
    }
    const railSelected =
      selection !== null
      || selectedLoopClipId.value !== null
      || railSetSelection.value !== null;
    memoryRailContext.value = { trackName: activeTrack.name, railSelected, keyRail };
  }, [
    selectedRotoKeyRail.value,
    selectedLoopClipId.value,
    railSetSelection.value,
    activeTrackIdForReads,
    efxPaintVersion.value,
    rotoPhysicalRevision.value,
    memoryRailContext,
  ]);
  // Identity-stable ports (the audioSectionPortsRef precedent): `read` resolves
  // the live engine and launch frame at call time, never captured here. The
  // purge functions are hoisted declarations below — a false return means
  // nothing was removed, never an error.
  const memorySectionPortsRef = useRef<StudioScriptMemorySectionPorts>({
    // 261027-klx: the watercolor registry is the whole script memory — the
    // snapshot needs no engine and no frame argument.
    read: () => readStudioScriptMemorySnapshot(),
    purgeFrame: (frame: number) => purgeMemoryScriptFrame(frame),
    purgeRail: (frames: readonly number[]) => purgeMemoryRailScripts(frames),
    clearRail: () => clearMemoryRailScripts(),
  });
  // Second stable ref: the Memory sheet's bundle never changes identity, so
  // the Studio view memo keeps returning the cached props (signal reads
  // bypass it inside RightPanelMemoryTab). 2026-12-07: the tab moved to the
  // floating Memory sheet opened from the tool rail.
  const memorySectionRef = useRef({
    ports: memorySectionPortsRef.current,
    frame: memoryFrame,
    railContext: memoryRailContext,
  });
  // quick-261023-ors Task 2: the two confirmed purges. Both remove ONLY the
  // script (the engine's pixels and ledger are never touched), and a successful
  // purge dispatches the snapshot cleanup immediately: the controller rewrites
  // the authoritative leg with the pruned payload, then deletes the stale
  // cache fallback. A false return means nothing was removed — never an error.
  function purgeMemoryScriptFrame(frame: number): boolean {
    if (!purgeAquarelleFrameScript(frame)) return false;
    // quick-261025-awl (D-02/D-03): only a purge of the CURRENT frame can move
    // the owner; purging another frame must never switch the active module.
    if (frame === (launchContextRef.current?.startFrame ?? -1)) applyFrameModuleState(frame);
    void studioScriptSnapshot.persistAfterPurge();
    return true;
  }
  function purgeMemoryRailScripts(frames: readonly number[]): boolean {
    let removed = 0;
    for (const frame of frames) removed += purgeAquarelleFrameScript(frame);
    if (removed === 0) return false;
    // quick-261025-awl: refresh only when the rail purge touched the live frame.
    const liveFrame = launchContextRef.current?.startFrame ?? -1;
    if (frames.includes(liveFrame)) applyFrameModuleState(liveFrame);
    void studioScriptSnapshot.persistAfterPurge();
    return true;
  }
  // quick-261101-f5v (D-07): the ONE post-purge settle for a Raster run (the
  // key action passes a single frame, the rail run every rastered frame).
  // Mirrors the Memory-tab rail purge: refresh the module only when the purge
  // touched the live frame, and write the snapshot ONCE — never one package
  // write per key.
  function finishRasterPurge(frames: readonly number[]): void {
    const liveFrame = launchContextRef.current?.startFrame ?? -1;
    if (frames.includes(liveFrame)) applyFrameModuleState(liveFrame);
    void studioScriptSnapshot.persistAfterPurge();
  }
  function clearMemoryRailScripts(): boolean {
    if (!purgeAllAquarelleKeyScripts()) return false;
    // quick-261025-awl: clear-all touches every frame, including the live one.
    const liveFrame = launchContextRef.current?.startFrame;
    if (liveFrame !== undefined) applyFrameModuleState(liveFrame);
    // WR-13: the whole-track clear is the ONE purge that may replace a refused
    // (unreadable) snapshot. The partial purges above must not.
    void studioScriptSnapshot.persistAfterPurge({ acknowledgeRefusedRestore: true });
    return true;
  }
  // 261024-p5q UAT: the sidebar Color tab is the ONE picker. Its commit
  // boundary (one per gesture) recolors the selected strokes while Select owns
  // the selection. Peek-only reads — the Studio body never subscribes it.
  const handleRightPanelColorCommit = useCallback((color: string) => {
    const ids = [...scriptSelectedStrokeIds.peek()];
    if (ids.length === 0) return;
    if (!aquarelleSelectMode.peek()) return;
    // 261111-wd6: with anchors selected on the OPEN path edit, the Color tab
    // writes the explicit per-vertex colour through the ONE path-edit commit
    // — one undo entry and one re-bake, never one per anchor. No anchor
    // selection (or no open edit, or a refused colour) keeps the shipped
    // stroke-level commit below unchanged.
    const anchorSelection = vectorPathSession.vectorAnchorSelection.peek();
    if (anchorSelection.length > 0) {
      const target = resolveAnchorWidthTarget({
        ids,
        pathEditMutationId: vectorPathSession.pathEditMutationId.peek(),
      });
      const commit = aquarellePathEditCommitRef.current;
      if (target !== null && commit !== null) {
        const stroke = getRecordedAquarelleStroke(target);
        const anchors = stroke ? normaliseAquarelleAnchors(stroke.anchors) : undefined;
        if (anchors !== undefined) {
          const next = buildAnchorColorCommit(anchors, anchorSelection, color);
          if (next !== null) {
            // 261112-hfk (CR-01): an unchanged gesture yields the same null
            // edit id as a refusal (in flight/unchanged, per the commit's own
            // docstring), so a no-op must return before the commit and publish
            // nothing; a genuine refusal still publishes through the untouched
            // block below.
            if (anchorColorCommitIsNoOp(anchors, next)) return;
            // 261111-wd6 (WR-01): a refused commit must publish, never look
            // like a success — the Vertex size commit already does (61-27).
            void commit(target, next).then((editId) => {
              if (editId !== null) return;
              setApplyMessage(ANCHOR_COLOR_COMMIT_REFUSED_MESSAGE);
              setApplyStatus('error');
              setLastError(ANCHOR_COLOR_COMMIT_REFUSED_MESSAGE);
            });
            return;
          }
        }
      }
    }
    void aquarelleAppearanceCommitRef.current?.(ids, { color });
  }, []);
  const rightPanel = rightPanelPropsMemo.resolve([settings.color, settings.background, settings.grainStrength, settings.grainScale, settings.paperEmboss, onion, isPlaying, staticControlsLocked, rotoLegacyInterpolationSettings, setOnion, updatePanelMotion, rotoScriptLibrary, rotoPlayScript, rotoScript, playButtonRef, selectedLoopClip, selectedKeyRailInspector, effectiveLinkedGroupIndex, linkedRotoGroups.length, handlePreviousLinkedGroup, handleNextLinkedGroup, handleGoToLinkedGroup, handleOpenRotoLoopEdit, handleCloseRotoLoopClip, handleOpenRotoKeyRailCycleEdit, handleCloseRotoKeyRail, handleScriptRowActivate, handleSelectedScriptLoadAndApply, setLastError, launchContext?.layerId, efxPaintVersion.value, setApplyMessage, selectedBackgroundClipId, backgroundClipSectionPortsRef, audioSectionPortsRef, rightPanelToolTab, handlePaperIdChange, handleBackgroundChange, handleGrainStrengthChange, handleGrainScaleChange, handlePaperEmbossChange, handleBrushSizeChange, handleRightPanelColorCommit, handleManualColorChanged, undo, redo, clearActiveSource, aquarelleSolidTuning.value, aquarelleStrokesRevision.value, projectCanvasWidth, autoColorPhotoAvailable, photoRevealFollowOpacity], () => {
    // 47-03 TML-04: the Track section always shows the ACTIVE track — the
    // document's activeTrackId authority (not the launch track) — so a
    // row-header click re-resolves the memo through efxPaintVersion and the
    // panel re-renders to the new track's name/opacity/blend.
    const document = launchContext?.layerId ? getEfxPaintDocument(launchContext.layerId) : undefined;
    const activeTrack = document?.tracks.find((track) => track.id === document.activeTrackId);
    // 261229-fu7 / 261229-m9x: the ONE Photo spray availability read — a
    // painted photo placement OR a frame-resolved Photo Reference placement —
    // echoed into the shared gate signal (guarded compare-then-write, the
    // sanctioned render-body echo) so the live config, the record snapshot and
    // the press seam all drop Photo spray to the neutral single-tip path when
    // the key has no photo. aquarelleStrokesRevision.value is a memo dep, so
    // adding/removing a photo re-resolves this factory and the echo follows;
    // projectCanvasWidth is a memo dep for the reference resolution.
    const photoTipsPhotoAvailable =
      listPhotoObjectRows(currentFrame).length > 0 ||
      (launchContext?.layerId !== undefined &&
        resolvePhotoReferencePlacementAt(launchContext.layerId, currentFrame, projectCanvasWidth) !== null);
    if (aquarellePhotoTipsAvailable.peek() !== photoTipsPhotoAvailable) {
      aquarellePhotoTipsAvailable.value = photoTipsPhotoAvailable;
    }
    const commitTrackDisplay = (mutate: (layerId: string, trackId: string) => TrackMutationResult) => {
      const layerId = launchContext?.layerId;
      const trackId = layerId ? getEfxPaintDocument(layerId)?.activeTrackId : undefined;
      if (!layerId || !trackId) return;
      const result = mutate(layerId, trackId);
      if (!result.ok) setApplyMessage(result.error);
    };
    return {
    color: settings.color,
    // 261018-f15 C2: the Paint-tab size rides the same router the top bar
    // uses — one write-through, never a second setter.
    onBrushSizeChange: handleBrushSizeChange,
    onion,
    onionDisabled: isPlaying,
    engineControlsDisabled: staticControlsLocked,
    playWiggle: rotoLegacyInterpolationSettings
      ? { strokeDeformation: rotoLegacyInterpolationSettings.deform, strokePosition: rotoLegacyInterpolationSettings.position, strokeRotation: rotoLegacyInterpolationSettings.rotation ?? 0, strokeScale: rotoLegacyInterpolationSettings.scale ?? 0 }
      : { strokeDeformation: 0, strokePosition: 0, strokeRotation: 0, strokeScale: 0 },
    trackName: activeTrack?.name ?? 'Paint 1',
    trackOpacity: activeTrack?.opacity ?? 1,
    trackBlendMode: activeTrack?.blendMode ?? 'normal',
    onTrackOpacityChange: (opacity: number) => commitTrackDisplay((layerId, trackId) => setTrackOpacity(layerId, trackId, opacity)),
    onTrackBlendChange: (mode: BlendMode) => commitTrackDisplay((layerId, trackId) => setTrackBlend(layerId, trackId, mode)),
    // 49-06 (S5): the Background Clip section props — the selection signal is
    // read by the right panel (38-11 signal-bypasses-memo) to flip the Track
    // tab; the ports are identity-stable so the memo stays cacheable.
    backgroundClipSection: launchContext?.layerId
      ? { layerId: launchContext.layerId, selectedBackgroundClipId, ports: backgroundClipSectionPortsRef.current }
      : undefined,
    // 261008-ryq Task 1: the sidebar Audio-tab ports — identity-stable ref;
    // the factory only ever reads `.current` (getController runs at
    // child-render time, never here). efxPaintVersion is already a memo dep,
    // so a document edit re-runs the factory and the rows refresh.
    audioSectionPorts: launchContext?.layerId ? audioSectionPortsRef.current : undefined,
    // 49-06 (UAT round 2): the Studio-owned tool tab signal — the right panel
    // reads it (38-11 signal-bypasses-memo) so a Paint track selection returns
    // to Track option and a Bg rail selection opens the Background option tab.
    toolTab: rightPanelToolTab,
    // 56-05 (D-09..D-12) + 261017-vcn I-04 remainder: shared-panel Paper
    // section ports — paper + background + the one grain pair.
    paperId: settings.background.startsWith('paper/') ? settings.background : 'paper/cold-press',
    background: settings.background,
    grainStrength: settings.grainStrength,
    grainScale: settings.grainScale,
    paperEmboss: settings.paperEmboss,
    onPaperIdChange: handlePaperIdChange,
    onBackgroundChange: handleBackgroundChange,
    onGrainStrengthChange: handleGrainStrengthChange,
    onGrainScaleChange: handleGrainScaleChange,
    onPaperEmbossChange: handlePaperEmbossChange,
    // 64-09 (MED-17 / D-06): the paint-layer document's emboss light — the
    // getter read 64-07 built (resolved at call time) and the ONE handler
    // above. `efxPaintVersion.value` is already a memo dep, so the factory
    // re-runs on every document edit without a second dep entry.
    light: documentLight(),
    onLightChange: handleDocumentLightChange,
    onLightCommit: handleDocumentLightCommit,
    // quick 261213-tpo (L6): the Solid Tuning bag — the live mirror value
    // (hydrated from the document at mount/undo/redo and updated on every
    // per-move write) plus the light handlers' twins. The signal is a memo dep
    // so hydration outside a document edit still re-resolves the factory.
    solidTuning: aquarelleSolidTuning.value,
    onSolidTuningChange: handleDocumentSolidTuningChange,
    onSolidTuningCommit: handleDocumentSolidTuningCommit,
    onColorChange: (color: string) => {
      handleManualColorChanged(color);
      paintStore.setForeground(color);
    },
    // 261230-7c0: the Color tab sub-tab variant's shared panel ports — the
    // Auto color Photo source gate and the Photo opacity follow readout.
    onColorCommit: handleRightPanelColorCommit,
    photoSourceAvailable: autoColorPhotoAvailable,
    photoRevealFollowOpacity,
    onOnionChange: setOnion,
    onPlayWiggleChange: updatePanelMotion,
    // UI checklist row 6 Actions tab: Undo | Redo | Clear frame — required by
    // PhysicsPaintRightPanel's props interface (I-09: they were missing and
    // the Actions tab buttons called undefined).
    onUndo: undo,
    onRedo: redo,
    onClearFrame: clearActiveSource,
    scripts: {
      library: rotoScriptLibrary,
      playScript: rotoPlayScript,
      rotoScript,
      playButtonRef,
      selectedLoopClip,
      linkedGroupNavigation: linkedRotoGroups.length === 0 || effectiveLinkedGroupIndex < 0
        ? null
        : {
          currentIndex: effectiveLinkedGroupIndex,
          total: linkedRotoGroups.length,
          onPrevious: handlePreviousLinkedGroup,
          onNext: handleNextLinkedGroup,
          onGoToGroup: handleGoToLinkedGroup,
        },
      onOpenLoopEdit: handleOpenRotoLoopEdit,
      onCloseLoopClip: handleCloseRotoLoopClip,
      // 58-05 (RAIL-01): the Selected Key Rail takeover consumes the memoized
      // projection plus the two rail-session handlers 58-03 typed.
      selectedKeyRail: selectedKeyRailInspector,
      onOpenKeyRailEdit: handleOpenRotoKeyRailCycleEdit,
      onCloseKeyRail: handleCloseRotoKeyRail,
      onSave: () => { void rotoScriptLibrary.saveActiveFrame(); },
      onActivateRow: (id: string) => { void handleScriptRowActivate(id); },
      onLoadAndApply: () => { void handleSelectedScriptLoadAndApply(); },
      onRefresh: () => { void rotoScriptLibrary.refresh(); },
    },
    };
  });
  const playScriptConfirmationOpen = rotoPlayScript.confirmationOpen.value;
  const playScriptDialog = playScriptDialogPropsMemo.resolve([rotoPlayScript, playScriptConfirmationOpen, playButtonRef, settings.color], () => ({
    playScript: rotoPlayScript,
    confirmationOpen: playScriptConfirmationOpen,
    // D-08R: live brush color prop — the dialog re-renders on right-panel picks (settings.color
    // identity change re-resolves the memo) while reading the single setBrushColor-owned source.
    brushColor: settings.color,
    returnFocusRef: playButtonRef,
  }));
  // Quick 261105-raf: the hook owns the pending post-rail conversion request and
  // its deferred answer; the floating dialog only reads/answers that bundle.
  const railConversionDialog = rotoTimelineActions.railConversionDialog;
  // 261027-klx: the engine-1 canvas-ready seam (history listener, preview-base
  // settle bump, mutation reservation, DEV probes, Brush Move re-entry) left
  // with engine-1. `AquarelleCanvasLayer` publishes the ONE `AquarelleEnginePort`
  // through the mount's `onEnginePortReady`; the ledger subscription below is
  // the only completion path.
  // 3.6 (261027-klx): completions arrive from the app-owned ledger, which emits
  // SYNCHRONOUSLY inside allocateStrokeMutation. The second argument is the
  // SAME memoized Roto port the clipboard keys its accepted-target WeakMap by
  // (`getAcceptedTarget` reads null for a different object identity).
  const canvasCompletedMutationImplRef = useRef<(mutation: CompletedPaintMutation) => void>(() => {});
  // 3.6: the ledger IS the completion source. Routing through the ref keeps the
  // Studio's existing completion ordering (the latest render's closure runs) and
  // lets the ledger fire synchronously inside allocateStrokeMutation.
  useEffect(() => paintMutationLedger.subscribe((mutation) => {
    canvasCompletedMutationImplRef.current(mutation);
  }), [paintMutationLedger]);
  canvasCompletedMutationImplRef.current = (mutation) => {
    // 260925-iy6 UAT follow-up: bump the paint version SYNCHRONOUSLY at finalize
    // so the program monitor redraws its live-overlay composite in the same
    // paint cycle as the engine's wet→dry handoff (no 1-frame hole).
    physicPaintVersion.value++;
    rotoScript.observeCompletedMutation(rotoMutationPort, mutation);
    const { kind, mutationId } = mutation;
    // 261027-klx: Water color is the only module. The engine-1 completion law
    // (applyCompletedBrushMutation + the sparse pixel capture) left with
    // engine-1 — the aquarelle sheet owns the cache pixels through its own
    // stroke capture. The Move history still records each paint barrier so the
    // auto-key paint group can pair its acceptance with the stroke.
    rotoMoveHistory.observePaintMutation(mutationId, kind);
  };
  const cachedRotoPlaybackComposition = useMemo(() => launchContext ? {
    width: projectCanvasWidth,
    height: projectCanvasHeight,
    background: buildRotoBackgroundMetadata(settings),
  } : null, [launchContext?.operationId, projectCanvasWidth, projectCanvasHeight, settings.background, settings.grainStrength, settings.grainScale, settings.paperEmboss]);
  const onionOverlayUrlsRef = useRef<string[]>([]);
  const onionOverlay = useMemo(() => {
    onionOverlayUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    onionOverlayUrlsRef.current = [];
    if (!onion.enabled || onionPreviewFrames.length === 0) return null;
    return onionPreviewFrames.map((frame) => {
      const url = URL.createObjectURL(new Blob([frame.bytes as Uint8Array<ArrayBuffer>], { type: 'image/webp' }));
      onionOverlayUrlsRef.current.push(url);
      return (
        <img key={`${frame.direction}-${frame.source}-${frame.frame}-${frame.distance}`} class={`physics-paint-onion-frame ${frame.kind === 'cached-composite' ? 'physics-paint-onion-cached-composite' : frame.direction === 'previous' ? 'physics-paint-onion-prev' : 'physics-paint-onion-next'}`} src={url} style={{ opacity: getOnionFrameOpacity(frame.distance, onion.opacity) }} alt="" />
      );
    });
  }, [onion.enabled, onion.opacity, onionPreviewFrames]);
  useEffect(() => () => {
    onionOverlayUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    onionOverlayUrlsRef.current = [];
  }, []);
  const rotoInputDisabledMessage = mutationLocked
    ? 'Finish the current Roto script operation.'
    : undefined;
  // 56-11: stroke-end record seam for Water color. The live aquarelle
  // surface owns rendering; this callback persists the full AquarelleStroke
  // (points + params) and enqueues a PaintStroke so the Roto script path
  // still sees the mark. Supersedes the params-only mutation-completion seam.
  //
  // script-playback-draws-nothing: the two engines disagree about point
  // space (aquarelle = document UV y-up, engine-1 = canvas pixels y-down).
  // aquarelleStrokeToPaintStroke is the ONE crossing — without it the saved
  // script stores 0..1 in a pixel slot and Play draws at the origin.
  // PLAY FIDELITY: the live layer reports the measured settle window on the
  // SAME stroke instance it recorded — this map resolves it to its mutation id
  // so the recorded cuisson can be replaced with the real one.
  const aquarelleStrokeMutationIdsRef = useRef(new WeakMap<AquarelleStroke, number>());
  // LIVE-SEED PARITY (post-UAT 2026-11-21): the id drawn at pointerdown for the
  // stroke the live engine is about to seed from. Read-and-cleared at stroke
  // end, whichever branch the handler takes — a refused gesture never leaks its
  // id into a later stroke.
  const aquarellePendingStrokeMutationIdRef = useRef<number | null>(null);
  // 261028-k03 D2: the Lift preflight. Runs at STROKE END, before the durable
  // pin and the script record, so a refused lift leaves no event and no
  // half-written base. The two booleans below are NOT the Script toggle and
  // must never be swapped:
  //   scripted    = a script ALREADY EXISTS for this frame BEFORE this stroke
  //                 (the preflight precedes recordAquarelleStrokeWhenEnabled,
  //                 so the lift itself is not yet counted);
  //   willPinBase = this stroke is about to pin the PRE-erase raster (the
  //                 recorder runs right after the preflight), so the erase
  //                 must replace that pinned raster with D^K.
  // `scripted` gates the durable REWRITE (a script already exists);
  // `willPinBase` gates the durable PIN OVERWRITE — punching only `scripted`
  // leaves the pre-erase raster pinned and the next Apply resurrects the
  // erased pixels (CONTEXT lines 62-63, truth-table row 7). The map's
  // `has(keyId)` term covers a surviving entry whose strokes were all deleted
  // (no script reported, but the base must still be punched).
  // The erase transaction is an identity-stable callback (it must stay out of
  // the stroke-end deps), so the document size it commits at is mirrored here
  // — a render-1 capture would keep a pre-hydration size forever.
  const aquarelleLiftSizeRef = useRef({ width: canvasWidth, height: canvasHeight });
  aquarelleLiftSizeRef.current = { width: canvasWidth, height: canvasHeight };
  // 261028-k03c D4: the base-recovery bake needs the Studio paper (the SAME
  // mapping Apply uses). The lift transaction is identity-stable and takes no
  // render deps, so the paper is mirrored per render like the size above.
  const aquarelleLiftPaperRef = useRef({ paperId: '', grainStrength: 0, grainScale: 1, paperEmboss: 0.3 });
  aquarelleLiftPaperRef.current = (() => {
    const bgMeta = buildRotoBackgroundMetadata(settings);
    return {
      paperId: bgMeta.background,
      grainStrength: bgMeta.grainStrength,
      grainScale: bgMeta.grainScale ?? 1,
      paperEmboss: bgMeta.paperEmboss ?? 0.3,
    };
  })();
  // 261028-k03d: the AUTHORITATIVE key payload. The display cache can still be
  // a stale transparent placeholder right after a settle commit (a 128-byte
  // frame while the key holds ~540 kB), so a base recovery inverted against the
  // display frame produces garbage and fails validation. Read the key's own
  // rendered bytes first; the display frame stays the fallback.
  // 261028-k03e: a key with NO committed pixels stores the engine's 128-byte
  // transparent placeholder. A 1080×1920 sheet that carries any pigment is
  // >100 kB, so a payload this small holds no paint and must never be used as
  // the recovery composite (the old code inverted against it, producing
  // clampRatio ≈ 0.17 and a blank refusal).
  // Threshold lives in ./roto/aquarelleFrameBytes (AQUARELLE_PLACEHOLDER_MAX_BYTES, quick 261230-oqo).
  const aquarelleKeyPayloadRef = useRef<(frame: number) => { bytes: Uint8Array; width: number; height: number } | null>(() => null);
  aquarelleKeyPayloadRef.current = (frame) => {
    const launch = launchContextRef.current;
    if (!launch) return null;
    const source = physicPaintStore.getRotoPhysicalRenderSource(launch.layerId, studioActiveTrackId(), frame);
    if (!source || source.kind === 'loop-placeholder') return null;
    const rendered = source.renderedFrame;
    const bytes = rendered.bytes;
    if (!bytes || bytes.length <= AQUARELLE_PLACEHOLDER_MAX_BYTES) return null;
    const size = aquarelleLiftSizeRef.current;
    return {
      bytes,
      width: rendered.width ?? size.width,
      height: rendered.height ?? size.height,
    };
  };
  // The recovery composite P: the key payload when it holds pixels, otherwise
  // the display cache. `null` = no committed pixels ANYWHERE — the script is
  // the key's complete content and its base is provably empty.
  const aquarelleCompositeRef = useRef<(frame: number) => { bytes: Uint8Array; width: number; height: number } | null>(() => null);
  aquarelleCompositeRef.current = (frame) => {
    const payload = aquarelleKeyPayloadRef.current(frame);
    if (payload) return payload;
    const display = findCachedRotoDisplayFrame(frame);
    if (!display?.bytes || display.bytes.length <= AQUARELLE_PLACEHOLDER_MAX_BYTES) return null;
    const size = aquarelleLiftSizeRef.current;
    return {
      bytes: display.bytes,
      width: display.width ?? size.width,
      height: display.height ?? size.height,
    };
  };
  const planAquarelleLiftErase = useCallback((frame: number): AquarelleLiftErasePlan => {
    const launch = launchContextRef.current;
    if (!launch) return { kind: 'normal' };
    const trackId = aquarelleSessionTrackIdRef.current ?? studioActiveTrackId();
    if (!trackId) return { kind: 'normal' };
    const document = physicPaintStore.getRotoPhysicalDocument(launch.layerId, trackId);
    if (!document) return { kind: 'normal' };
    const target = classifyPhysicPaintRotoGroupFrameTarget({ document, appFrame: frame });
    // An EMPTY frame (no key yet) has no committed paint to punch: Lift belongs
    // to the live-sheet path. Never the group refusal.
    if (target.kind === 'empty') return { kind: 'normal' };
    if (target.kind !== 'ordinary-key') return { kind: 'refuse', message: AQUARELLE_LIFT_GROUP_REFUSAL };
    const scriptRecordingOn = aquarelleScriptRecordingEnabled.peek();
    // 261028-k03f: only a PAINT-BEARING script owns the frame. A lift-only
    // timeline (a raster lift recorded by an older build) carries an erase but
    // no source paint — its bake is blank, so the scripted path would publish
    // that blank over the raster pixels.
    const scripted = hasAquarellePaintScriptForFrame(frame);
    const willPinBase = scriptRecordingOn && scripted
      && !aquarelleDurableBaseByKeyRef.current.has(target.keyId);
    const rasterBacked = findCachedRotoDisplayFrameRef.current(frame) !== null;
    // Defensive: the pointerdown gate already stopped this gesture.
    if (!scriptRecordingOn && scripted) return { kind: 'refuse', message: AQUARELLE_LIFT_SCRIPT_OFF_REFUSAL };
    // A live sheet with paint needs no punch — the engine already erased it and
    // the capture commits the sheet. An EMPTY sheet whose key has no
    // displayable source has nothing to erase: recording a lift here would pin
    // a base the punch never touches, and a later Apply could bring it back.
    if (!rasterBacked) {
      return aquarelleSheetHasPaintRef.current
        ? { kind: 'normal' }
        : { kind: 'refuse', message: AQUARELLE_LIFT_NO_CACHE_REFUSAL };
    }
    // A reopened scripted key whose pre-script base was never pinned: a MISSING
    // entry (`has === false`) is UNKNOWN, distinct from a known-empty `null`.
    // 261028-k03c D4 (truth-table row 3): the composite P already holds BOTH
    // the script pigment and that pre-script base, so the erase RECOVERS the
    // base from the key payload plus a raw script bake and validates it at
    // ≤3/255 instead of refusing.
    // 261028-k03d: a failed recovery must NOT lock the key out for the rest of
    // the session — one transient failure (a stale display frame, a busy bake)
    // used to poison the key and made Lift "work once". Each gesture retries
    // and re-validates; the memo stays diagnostic-only.
    if (scripted && !aquarelleDurableBaseByKeyRef.current.has(target.keyId)) {
      return {
        kind: 'erase',
        frame,
        trackId,
        keyId: target.keyId,
        scripted,
        willPinBase: false,
        recoverBase: true,
      };
    }
    return { kind: 'erase', frame, trackId, keyId: target.keyId, scripted, willPinBase, recoverBase: false };
  }, []);
  // 261028-k03b: the live erase preview. The engine hands over the exact dab
  // it applied; only a CACHED-display lift needs it — a live sheet already
  // shows the engine's own erase. The plan is resolved once per stroke here
  // (a store read per dab would be wasteful) and cleared at stroke end.
  const aquarelleLiftPreviewPlanRef = useRef<{ frame: number; active: boolean } | null>(null);
  // 261028-k03h: the EXACT dabs the engine applied for the gesture in flight.
  // The punch used to re-derive them from the recorded stroke
  // (collectLiftDabs), and its spacing law drifts from the engine's — UAT:
  // "the erase is offset in the direction of the stroke, it erases more".
  // The engine stream is the only WYSIWYG source; the recorded stroke stays
  // as the fallback when no dabs were captured (legacy/queued plans).
  const aquarelleLiftGestureDabsRef = useRef<LiftDab[]>([]);
  const handleAquarelleLiftDab = useCallback(
    (x: number, y: number, r: number, amount: number, angle: number) => {
      aquarelleLiftGestureDabsRef.current.push({ x, y, r, amount, angle });
      const frame = launchContextRef.current?.startFrame ?? 0;
      const cached = aquarelleLiftPreviewPlanRef.current;
      let active: boolean;
      if (cached !== null && cached.frame === frame) {
        active = cached.active;
      } else {
        active = planAquarelleLiftErase(frame).kind === 'erase';
        aquarelleLiftPreviewPlanRef.current = { frame, active };
        if (active) beginAquarelleLiftPreview(frame);
      }
      if (!active) return;
      // 261028-k03c: the dab is forwarded UNCHANGED — the preview resolves the
      // tip shape once per gesture (AquarelleCachedBaseLayer.begin).
      pushAquarelleLiftPreviewDab({ x, y, r, amount, angle });
    },
    [planAquarelleLiftErase],
  );
  // The re-bake seam, mirrored through a ref: this transaction is identity
  // stable (it must stay out of the stroke-end deps), so it must never close
  // over a render's controller object.
  const aquarelleRebakeRef = useRef<((events: ReturnType<typeof getAquarelleEventsForFrame>) => Promise<boolean>) | null>(null);
  aquarelleRebakeRef.current = (events) => rotoScript.applyAquarelleTimeline(events);
  // 261031-qps (Quick B): the pre-edit recovery bake below replays the frame's
  // recorded timeline — Dry events INCLUDED — because a script bake must
  // reproduce every recorded action. That is a BAKE input, never a base
  // decision: the authority's strokes-only probe alone decides the base, so the
  // Dry-inclusive probe is kept OUT of the ensure body on purpose.
  const aquarelleRecoveryEvents = (appFrame: number) => getAquarelleEventsForFrame(appFrame);
  // 261028-k03d: legacy keys carry a script but no durable pre-script base, so
  // every script edit used to fail closed ('durable-base-unknown'). Recover that
  // base ONCE, before the edit mutates the timeline: P is the key payload and S
  // is the PRE-edit script bake, which is exactly the pair the inversion needs.
  // The validated base is seeded into the snapshot map, so later edits and
  // Apply find it. A failed recovery changes nothing (the publish still refuses).
  const ensureAquarelleDurableBaseRef = useRef<(appFrame: number) => Promise<boolean>>(async () => false);
  ensureAquarelleDurableBaseRef.current = async (appFrame) => {
    const launch = launchContextRef.current;
    if (!launch) return false;
    const trackId = studioActiveTrackId();
    const record = physicPaintStore.getRotoRealKeyRecordByAppFrame(launch.layerId, trackId, appFrame);
    if (!record) return true;
    const map = aquarelleDurableBaseByKeyRef.current;
    const payload = aquarelleCompositeRef.current(appFrame);
    // 261031-qps: the ONE base decision, shared with every other script path.
    // `hasAquarelleScriptForFrame` is STROKES ONLY: a Dry-only timeline still
    // counts as unscripted, so the raster under it is the pre-script cache and
    // takes the pin path instead of refusing.
    const resolution = resolveScriptBase(record.keyId, scriptBaseLookupFor(
      () => (payload ? toScriptBaseBuffer(payload.bytes) : null),
      () => hasAquarelleScriptForFrame(record.appFrame),
    ));
    if (!resolution.ok) {
      if (!payload) {
        // 261028-k03e: no committed pixels anywhere. The script IS the key's
        // complete content, so its pre-script base is the KNOWN-EMPTY base (the
        // same `null` a blank promotion writes) — never a reason to block the
        // edit. Adopt it and skip the expensive bake entirely.
        map.set(record.keyId, null);
        aquarelleRecoveredBaseKeyIdsRef.current.delete(record.keyId);
        bumpAquarelleStrokesRevision();
        studioScriptSnapshot.markDirty();
        recordAquarelleRenderSplitEvent('lift-erase', {
          frame: appFrame,
          trackId,
          keyId: record.keyId,
          scripted: true,
          willPinBase: false,
          stage: 'base-recovery-ok',
          source: 'pre-edit',
          reason: 'no-visible-payload',
          baseInk: 0,
          // 261029-bks: no bake ran on this path — the honest value is null.
          diagnostics: null,
        });
        return true;
      }
      // The authority refused the base and committed pixels DO exist: the
      // pre-edit bake plus inversion below is the last-resort recovery step.
    } else {
      // A reveal-owned key's picture is wash × placed reference, never a pixel
      // base — the edit path needs no base at all.
      if (resolution.kind === 'reveal') return true;
      // An already-proven base (persisted SNAP v5, or a recovered session base)
      // needs no pin.
      if (!resolution.persistPin) return true;
      // A freshly pinned pre-script cache: the key has no recorded strokes, so
      // its current payload IS that cache. Persist it; never mark it recovered.
      pinScriptBase(record.keyId, resolution, { appFrame, source: 'raster-key-edit' });
      bumpAquarelleStrokesRevision();
      return true;
    }
    // 261029-bks: the pre-edit bake's diagnostics, carried onto every
    // lift-erase record of this recovery.
    let recoveryDiagnostics: AquarelleApplyDiagnostics | null = null;
    const size = { width: payload.width, height: payload.height };
    try {
      const baked = await bakeAquarelleEventsToFrame({
        events: aquarelleRecoveryEvents(appFrame),
        size,
        paper: aquarelleLiftPaperRef.current,
        light: documentLight(),
        paperSeed: documentPaperSeed(),
        // 261222-fhh UAT: the recovery bake compares against the compensated
        // live/cached sheet, so it must export under the same alignment.
        paperFondAligned: getAquarellePaperFondAligned(),
        // quick 261213-tpo (L6): the recovery bake reproduces the live surface
        // under the document's tuning, beside the light and the sheet seed.
        solidTuning: documentSolidTuning(),
        // quick 261228-jgk: the reveal photo source — the document photo
        // reference at the recovered frame feeds the photoPrint photo base.
        photoBaseReference: (frame) => {
          const layerId = launchContext?.layerId;
          return layerId ? resolvePhotoReferencePlacementAt(layerId, appFrame + frame, projectCanvasWidth) : null;
        },
        onDiagnostics: (diagnostics) => {
          recoveryDiagnostics = diagnostics;
        },
      });
      if (!baked) {
        recordAquarelleRenderSplitEvent('lift-erase', {
          frame: appFrame,
          trackId,
          keyId: record.keyId,
          scripted: true,
          willPinBase: false,
          stage: 'base-recovery-failed',
          source: 'pre-edit',
          reason: 'bake',
          diagnostics: recoveryDiagnostics,
        });
        return false;
      }
      const recovery = await recoverAquarelleDurableBase({
        displayBytes: payload.bytes,
        scriptBytes: baked.bytes,
        size,
        appFrame,
      });
      if (!recovery.ok) {
        recordAquarelleRenderSplitEvent('lift-erase', {
          frame: appFrame,
          trackId,
          keyId: record.keyId,
          scripted: true,
          willPinBase: false,
          stage: 'base-recovery-failed',
          source: 'pre-edit',
          reason: recovery.reason,
          meanError: recovery.meanError,
          clampRatio: recovery.clampRatio,
          saturatedColorError: recovery.saturatedColorError,
          correlation: recovery.correlation ?? null,
          darkerChannels: recovery.emptyProof?.darkerChannels ?? null,
          diagnostics: recoveryDiagnostics,
        });
        return false;
      }
      // 261028-k03e: the display is nowhere darker than the bake — there is no
      // pre-script pigment to preserve, so the known-empty base is the exact
      // truth. Storing `null` (not a white payload) keeps later publishes on
      // the raw-bake path with no composite at all.
      map.set(record.keyId, recovery.kind === 'empty' ? null : recovery.bytes);
      // k03i: a recovered base is session-only; a proven-empty one is trusted.
      if (recovery.kind === 'empty') aquarelleRecoveredBaseKeyIdsRef.current.delete(record.keyId);
      else aquarelleRecoveredBaseKeyIdsRef.current.add(record.keyId);
      bumpAquarelleStrokesRevision();
      studioScriptSnapshot.markDirty();
      recordAquarelleRenderSplitEvent('lift-erase', {
        frame: appFrame,
        trackId,
        keyId: record.keyId,
        scripted: true,
        willPinBase: false,
        stage: 'base-recovery-ok',
        source: 'pre-edit',
        reason: recovery.kind === 'empty' ? 'empty-base-proof' : 'recovered',
        meanError: recovery.meanError,
        baseInk: recovery.kind === 'empty' ? 0 : recovery.baseInk,
        clampRatio: recovery.clampRatio,
        saturatedColorError: recovery.saturatedColorError,
        correlation: recovery.correlation,
        darkerChannels: recovery.emptyProof.darkerChannels,
        diagnostics: recoveryDiagnostics,
      });
      return true;
    } catch {
      return false;
    }
  };
  // 261028-k03b: the lift transaction. Two truths, by frame state:
  //
  //  SCRIPTED (a script existed before this stroke) — the script bake owns the
  //  displayed frame. Punch ONLY the durable PRE-script base (paint the bake
  //  cannot recreate) and re-bake through the shared Apply pipeline. A
  //  composite punch would be discarded by that bake (the visible no-op) and
  //  the script could never reproduce it elsewhere (copy/apply mismatch).
  //
  //  RASTER-ONLY (no script to replay) — the punch IS the frame's content:
  //  punch the displayed composite, commit through the physical-edit
  //  transaction, and refresh the display. Permanent (D4).
  //
  // Both paths are refs-only so the callback never captures a stale render.
  const runAquarelleLiftErase = useCallback(async (
    plan: Extract<AquarelleLiftErasePlan, { kind: 'erase' }>,
    stroke: AquarelleStroke,
    engineDabs?: readonly LiftDab[],
  ): Promise<void> => {
    if (aquarelleLiftEraseInFlightRef.current) {
      aquarelleLiftErasePendingRef.current.push({ ...plan, stroke, engineDabs });
      return;
    }
    aquarelleLiftEraseInFlightRef.current = true;
    // 261028-k03c D7/T-k03c-04: fence the automatic settle captures of THIS
    // (frame, track) for the duration of the transaction. The queued re-entry
    // re-sets it synchronously after `finish` clears it.
    aquarelleLiftEraseTargetRef.current = { frame: plan.frame, trackId: plan.trackId };
    // CR-01: the transaction awaits for seconds, so the user can switch tracks
    // from the Studio rail or move the playhead while it runs. The plan IS the
    // entry identity; every side effect that belongs to (frame, track)
    // re-checks the live edit target first, so an old keyId can never pair
    // with another track's display bytes/events, reset the wrong sheet,
    // re-bake the wrong frame's timeline or persist a wrong base.
    const stillOnEditTarget = (frame: number, trackId: string): boolean => {
      const liveLaunch = launchContextRef.current;
      if (!liveLaunch || liveLaunch.startFrame !== frame) return false;
      // The document is the routing authority (a rail switch moves it first);
      // the session pin lags a switch commit by one effect, so BOTH must agree.
      if (studioActiveTrackId() !== trackId) return false;
      const sessionTrack = aquarelleSessionTrackIdRef.current;
      return sessionTrack === null || sessionTrack === trackId;
    };
    const publish = (message: string) => {
      setApplyMessage(message);
      setApplyStatus('error');
      setLastError(message);
    };
    const finish = () => {
      aquarelleLiftEraseInFlightRef.current = false;
      aquarelleLiftEraseTargetRef.current = null;
      // CR-01: a queued plan whose (frame, track) no longer matches the live
      // edit target is dropped — replaying it would apply a stale frame's
      // events to the new session. A matching plan re-enters as before.
      for (;;) {
        const pending = aquarelleLiftErasePendingRef.current.shift();
        if (!pending) return;
        const { stroke: pendingStroke, engineDabs: pendingDabs, ...pendingPlan } = pending;
        if (stillOnEditTarget(pendingPlan.frame, pendingPlan.trackId)) {
          void runAquarelleLiftErase({ kind: 'erase', ...pendingPlan }, pendingStroke, pendingDabs);
          return;
        }
        recordAquarelleRenderSplitEvent('lift-erase', {
          frame: pendingPlan.frame,
          trackId: pendingPlan.trackId,
          keyId: pendingPlan.keyId,
          scripted: pendingPlan.scripted,
          willPinBase: pendingPlan.willPinBase,
          stage: 'queue-navigation-drift',
        });
      }
    };
    // The session pin is moved BEFORE the commit await (a settle capture
    // enqueued mid-punch would otherwise merge over the pre-erase base), and
    // restored if the commit does not acknowledge.
    let mergeBasePinned = false;
    let previousMergeBase: typeof aquarelleMergeBaseRef.current = null;
    // CR-01: abandon when the live edit target moved. Nothing is published —
    // the user is looking at another frame/track, so this frame's failure copy
    // would be misleading — and the map, sheet and timeline stay untouched.
    const abandonIfDrifted = (stage: string): boolean => {
      if (stillOnEditTarget(plan.frame, plan.trackId)) return false;
      if (mergeBasePinned) aquarelleMergeBaseRef.current = previousMergeBase;
      revertAquarelleLiftPreview();
      recordAquarelleRenderSplitEvent('lift-erase', {
        frame: plan.frame,
        trackId: plan.trackId,
        keyId: plan.keyId,
        scripted: plan.scripted,
        willPinBase: plan.willPinBase,
        stage: 'navigation-drift',
        driftStage: stage,
      });
      return true;
    };
    try {
      const launch = launchContextRef.current;
      if (!launch) {
        publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
        revertAquarelleLiftPreview();
        return;
      }
      // EAGER SHEET SNAPSHOT (raster-only commits it), taken before any
      // asynchronous hop. The live layer clears the sheet on frame leave, so a
      // read taken later can commit an empty or wrong-frame capture.
      const sheet = plan.scripted ? null : (aquarelleSnapshotRef.current?.() ?? null);
      if (!plan.scripted && !sheet) {
        publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
        revertAquarelleLiftPreview();
        return;
      }
      // DRAIN THIS FRAME'S IN-FLIGHT SETTLE CAPTURE before any base is read.
      // flushLivePixels awaits the live-pixel transaction flush AND that
      // identity's parent-delivery chain, so a settle capture that already
      // read the PRE-erase merge base and is encoding cannot land after the
      // erase and restore the old base. A bare invalidateLivePixels is NOT a
      // substitute: invalidation cannot stop a commit that already passed its
      // stale-before-commit check (rotoLivePixelCacheTransactions.ts:186).
      try {
        await rotoPersistenceRef.current.flushLivePixels(plan.frame, plan.trackId);
      } catch {
        publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
        aquarelleResetSheetRef.current?.();
        revertAquarelleLiftPreview();
        return;
      }
      if (abandonIfDrifted('flush')) return;
      const size = aquarelleLiftSizeRef.current;
      // 261028-k03c: ONE shape resolution for the whole transaction — the
      // recorded brush's tip/aspect/rotation drives both the per-dab angles
      // and every punch below, so the committed erase can never disagree with
      // the live pass or the preview.
      const shape = liftShapeForStroke(stroke);
      // 261028-k03h: the engine's own dab stream IS the erase the user saw
      // (and the preview punched). Re-deriving it from the recorded stroke
      // drifted along the stroke and erased more (UAT).
      const dabs = engineDabs !== undefined && engineDabs.length > 0
        ? engineDabs
        : collectLiftDabs(stroke, size, shape);
      if (dabs.length === 0) {
        revertAquarelleLiftPreview();
        return;
      }
      // 261028-k03i: a recovery that PROVES the base empty also produces the
      // clean scene (the script bake). The instant commit uses those bytes
      // instead of the committed composite, so the first post-repair lift also
      // drops any wash ghost an earlier forged base left in the payload.
      let recoverySceneBytes: Uint8Array | null = null;
      if (plan.scripted) {
        // SCRIPT-AUTHORITATIVE. The durable base is the only pre-script paint
        // the bake cannot recreate; erase it (permanent by nature), then let
        // the script bake draw the frame with the recorded lift. The event is
        // already in the timeline (the record ran before this call).
        //
        // SINGLE-PUNCH LAW (261028-k03c): exactly one punchTransmittanceBytes
        // per lift transaction on every path. A recoverBase plan OWNS its punch
        // below; running this block too would punch t^K twice (t^(K·K)) and the
        // map must hold exactly t^K.
        //
        // 261028-k03h: re-derive the need at TRANSACTION time. A queued plan
        // carries the stroke-end snapshot, which predates a concurrent
        // transaction adopting this key's base — the second rapid stroke then
        // re-ran a 3–5 s recovery and committed identical bytes (UAT).
        const needsRecovery = !aquarelleDurableBaseByKeyRef.current.has(plan.keyId);
        if (needsRecovery) {
          const mutationId = aquarelleStrokeMutationIdsRef.current.get(stroke);
          recordAquarelleRenderSplitEvent('lift-erase', {
            frame: plan.frame,
            trackId: plan.trackId,
            keyId: plan.keyId,
            scripted: true,
            willPinBase: false,
            stage: 'base-recovery-start',
          });
          // 261029-bks: the recovery bake's diagnostics — declared before both
          // closures so every lift-erase record of this flow can carry it
          // (null on the no-visible-payload path, where no bake ran).
          let recoveryDiagnostics: AquarelleApplyDiagnostics | null = null;
          // D4 / T-k03c-02 fail-closed: a base is adopted ONLY after the
          // pigment-alpha recomposition validates at ≤3/255. Nothing may
          // survive a failed recovery — not the event just recorded, not the
          // live sheet session, not the painted preview.
          const failRecovery = (
            reason: string,
            meanError?: number,
            clampRatio?: number,
            saturatedColorError?: number,
            correlation?: number,
          ) => {
            aquarelleLiftRecoveryFailedRef.current.add(plan.keyId);
            recordAquarelleRenderSplitEvent('lift-erase', {
              frame: plan.frame,
              trackId: plan.trackId,
              keyId: plan.keyId,
              scripted: true,
              willPinBase: false,
              stage: 'base-recovery-failed',
              reason,
              meanError: meanError ?? null,
              clampRatio: clampRatio ?? null,
              saturatedColorError: saturatedColorError ?? null,
              correlation: correlation ?? null,
              diagnostics: recoveryDiagnostics,
            });
            if (mutationId !== undefined && deleteAquarelleStrokesFromScript([mutationId]) > 0) {
              studioScriptSnapshot.markDirty();
            }
            aquarelleResetSheetRef.current?.();
            revertAquarelleLiftPreview();
            // 261028-k03d: never leave the frame blank. Clearing the live sheet
            // is correct only when the cache already shows the key; on the
            // legacy path the visible paint still lived on the sheet, so force
            // the same content-token reconcile the Apply/commit paths use.
            if (launchContextRef.current?.startFrame === plan.frame) {
              const generation = Math.max(
                rotoPreviewBaseContentToken(),
                previewBasePort.getAppliedPreviewBaseContentToken() ?? 0,
              );
              loadCachedRotoReferenceFrame(plan.frame, previewBasePort, undefined, true, generation);
              physicPaintVersion.value++;
            }
            publish(AQUARELLE_LIFT_UNKNOWN_BASE_REFUSAL);
          };
          // P = the composite that contains BOTH the script pigment and the
          // pre-script base. Prefer the key payload: the display cache can be a
          // stale transparent placeholder after a settle commit (261028-k03d).
          // 261028-k03e: `null` means NEITHER source holds pixels — the script
          // is the key's complete content and its base is provably empty.
          const display = aquarelleCompositeRef.current(plan.frame);
          const adoptKnownEmpty = (reason: string, extra: Record<string, unknown> = {}) => {
            aquarelleDurableBaseByKeyRef.current.set(plan.keyId, null);
            aquarelleRecoveredBaseKeyIdsRef.current.delete(plan.keyId);
            bumpAquarelleStrokesRevision();
            studioScriptSnapshot.markDirty();
            recordAquarelleRenderSplitEvent('lift-erase', {
              frame: plan.frame,
              trackId: plan.trackId,
              keyId: plan.keyId,
              scripted: true,
              willPinBase: false,
              stage: 'base-recovery-ok',
              reason,
              baseInk: 0,
              diagnostics: recoveryDiagnostics,
              ...extra,
            });
          };
          if (!display) {
            // No punch: the recorded lift event erases through the re-bake, and
            // an empty base has no payload to punch.
            adoptKnownEmpty('no-visible-payload');
          } else {
            // S = a raw bake of this frame's timeline WITHOUT the lift event
            // this stroke just recorded — the bake must show the script BEFORE
            // the erase, exactly what the displayed composite was built from.
            const events = getAquarelleEventsForFrame(plan.frame).filter((event) => {
              if (mutationId === undefined) return true;
              // Dry events carry no engine payload and always stay (D-15).
              if (!('engine' in event)) return true;
              const payload = event.engine as AquarelleStrokePayload;
              return payload.mutationId !== mutationId;
            });
            const baked = await bakeAquarelleEventsToFrame({
              events,
              size,
              paper: aquarelleLiftPaperRef.current,
              light: documentLight(),
              paperSeed: documentPaperSeed(),
              // 261222-fhh UAT: same alignment as the displayed sheet being
              // compared (see the pre-edit recovery bake above).
              paperFondAligned: getAquarellePaperFondAligned(),
              solidTuning: documentSolidTuning(),
              // quick 261228-jgk: the reveal photo source — resolved through the
              // ref-derived launch (the callback deps are []).
              photoBaseReference: (frame) => resolvePhotoReferencePlacementAt(launch.layerId, plan.frame + frame, launch.width ?? DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH),
              onDiagnostics: (diagnostics) => {
                recoveryDiagnostics = diagnostics;
              },
            });
            if (abandonIfDrifted('recovery-bake')) return;
            if (!baked) {
              failRecovery('bake');
              return;
            }
            const recovery = await recoverAquarelleDurableBase({
              displayBytes: display.bytes,
              scriptBytes: baked.bytes,
              size,
              appFrame: plan.frame,
            });
            if (abandonIfDrifted('recovery-validate')) return;
            if (!recovery.ok) {
              failRecovery(
                recovery.reason,
                recovery.meanError,
                recovery.clampRatio,
                recovery.saturatedColorError,
                recovery.correlation,
              );
              return;
            }
            if (recovery.kind === 'empty') {
              // The provable region shows no pre-script pigment. Adopt the
              // known-empty base; the lift event alone erases through the
              // re-bake (no punch), and the bake is the CLEAN scene for the
              // instant commit.
              recoverySceneBytes = baked.bytes;
              adoptKnownEmpty('empty-base-proof', {
                meanError: recovery.meanError,
                clampRatio: recovery.clampRatio,
                saturatedColorError: recovery.saturatedColorError,
                correlation: recovery.correlation,
                darkerChannels: recovery.emptyProof.darkerChannels,
              });
            } else {
              recordAquarelleRenderSplitEvent('lift-erase', {
                frame: plan.frame,
                trackId: plan.trackId,
                keyId: plan.keyId,
                scripted: true,
                willPinBase: false,
                stage: 'base-recovery-ok',
                reason: 'recovered',
                meanError: recovery.meanError,
                baseInk: recovery.baseInk,
                clampRatio: recovery.clampRatio,
                saturatedColorError: recovery.saturatedColorError,
                correlation: recovery.correlation,
                diagnostics: recoveryDiagnostics,
              });
              // (d) Adopt the validated base for THIS session. A recovered base
              // is never written to the snapshot (k03i): it would outlive the
              // evidence it was inferred from.
              aquarelleDurableBaseByKeyRef.current.set(plan.keyId, recovery.bytes);
              aquarelleRecoveredBaseKeyIdsRef.current.add(plan.keyId);
              bumpAquarelleStrokesRevision();
              studioScriptSnapshot.markDirty();
              // (e) THE ONE PUNCH of a recoverBase transaction: the recovered
              // base becomes t^K in the map. The punch above was skipped.
              const punchedRecovered = await punchTransmittanceBytes(recovery.bytes, size, dabs, {
                appFrame: plan.frame,
                shape,
              });
              if (abandonIfDrifted('recovery-punch')) return;
              if (!punchedRecovered) {
                aquarelleResetSheetRef.current?.();
                revertAquarelleLiftPreview();
                publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
                return;
              }
              aquarelleDurableBaseByKeyRef.current.set(plan.keyId, punchedRecovered.bytes);
              bumpAquarelleStrokesRevision();
              studioScriptSnapshot.markDirty();
            }
          }
        } else {
          const durable = aquarelleDurableBaseByKeyRef.current.get(plan.keyId);
          if (durable === undefined) {
            publish(AQUARELLE_LIFT_UNKNOWN_BASE_REFUSAL);
            revertAquarelleLiftPreview();
            return;
          }
          if (durable !== null) {
            const punchedDurable = await punchTransmittanceBytes(durable, size, dabs, {
              appFrame: plan.frame,
              shape,
            });
            if (abandonIfDrifted('scripted-punch')) return;
            if (!punchedDurable) {
              publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
              revertAquarelleLiftPreview();
              return;
            }
            aquarelleDurableBaseByKeyRef.current.set(plan.keyId, punchedDurable.bytes);
            // WR-02: the snapshot content signature is the aquarelle revision
            // alone and markDirty no-ops on an unchanged one, so the bump is
            // the load-bearing write — exactly like the other three durable
            // writes. Without it the pre-punch base can be the one saved and a
            // leave/return resurrects the erased pixels.
            bumpAquarelleStrokesRevision();
            studioScriptSnapshot.markDirty();
          }
        }
        // 261028-k03g (user decision): NO RE-BAKE. The erase the engine already
        // showed IS the result — the display must never replay a whole session
        // to show it. The script keeps the recorded lift event and the durable
        // base is already punched, so the next Move/Delete/Apply re-bakes the
        // truth; a Lift itself just commits the live result.
        if (abandonIfDrifted('script-tail')) return;
        const composite = aquarelleCompositeRef.current(plan.frame);
        // k03i: a proven-empty base means the script IS the whole scene, so the
        // fresh recovery bake is the correct punch source — the committed
        // composite may still carry a previous forged base's ghost.
        const sceneBytes = recoverySceneBytes ?? composite?.bytes ?? null;
        if (!sceneBytes) {
          aquarelleResetSheetRef.current?.();
          // No committed pixels to punch (legacy placeholder key): the scripted
          // re-bake is the only render left.
          recordAquarelleRenderSplitEvent('lift-erase', {
            frame: plan.frame,
            trackId: plan.trackId,
            keyId: plan.keyId,
            scripted: true,
            willPinBase: false,
            stage: 'script-rebake',
          });
          const rebake = aquarelleRebakeRef.current;
          const ok = rebake ? await rebake(getAquarelleEventsForFrame(plan.frame)) : false;
          if (abandonIfDrifted('script-rebake-apply')) return;
          if (!ok) {
            aquarelleResetSheetRef.current?.();
            revertAquarelleLiftPreview();
            publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
            return;
          }
          setLastError(null);
          return;
        }
        // 261028-k03h: punch BEFORE the sheet reset. The live sheet keeps the
        // session's paint visible for the whole punch+encode (2–3 s) and the
        // preview already holds the erase on the cached base. The old order
        // reset first, so the frame sat blank until the commit landed (UAT:
        // "a paint reset with empty paint for 3 seconds").
        const compositePunch = await punchTransmittanceBytes(sceneBytes, size, dabs, {
          appFrame: plan.frame,
          shape,
        });
        if (!compositePunch) {
          aquarelleResetSheetRef.current?.();
          revertAquarelleLiftPreview();
          publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
          return;
        }
        // The preview already punched the visible base with these exact dabs,
        // so dropping the sheet reveals the erased result — never a flash.
        aquarelleResetSheetRef.current?.();
        previousMergeBase = aquarelleMergeBaseRef.current;
        mergeBasePinned = true;
        aquarelleMergeBaseRef.current = {
          appFrame: plan.frame,
          trackId: plan.trackId,
          base: {
            frameIndex: 0,
            appFrame: plan.frame,
            bytes: compositePunch.bytes,
            width: size.width,
            height: size.height,
          },
        };
        // 261028-k03h: an UNCHANGED punch has nothing to persist — the key
        // payload already holds exactly these bytes (UAT: the second stroke of
        // a fast double-lift punched an already-erased area, the coordinator
        // rejected it as `changed:false`, and the failure path reverted the
        // preview for a benign no-op). Finish as committed instead.
        if (compositePunch.changed === false) {
          setApplyMessage(AQUARELLE_LIFT_PERMANENT_MESSAGE);
          setApplyStatus('idle');
          setLastError(null);
          recordAquarelleRenderSplitEvent('lift-erase', {
            frame: plan.frame,
            trackId: plan.trackId,
            keyId: plan.keyId,
            scripted: true,
            willPinBase: false,
            stage: 'committed-instant',
            attempts: 0,
            unchanged: true,
          });
          return;
        }
        // Direct encode of the punched composite. The live sheet is NOT merged:
        // it holds this session's strokes and the composite already carries
        // what was committed — a merge would double-apply them.
        const commitInstant = async () => rotoPersistenceRef.current.captureLivePixels({
          layerId: launch.layerId,
          trackId: plan.trackId,
          appFrame: plan.frame,
          liveAlphaCanvas: compositePunch.canvas,
          cachedBase: null,
          baseCanvas: null,
          mergeBlend: 'pigment-alpha',
          size,
        });
        let instantAttempts = 1;
        let instantOk = await commitInstant();
        if (!instantOk) {
          instantAttempts = 2;
          instantOk = await commitInstant();
        }
        if (!instantOk) {
          aquarelleMergeBaseRef.current = previousMergeBase;
          revertAquarelleLiftPreview();
          publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
          recordAquarelleRenderSplitEvent('lift-erase', {
            frame: plan.frame,
            trackId: plan.trackId,
            keyId: plan.keyId,
            scripted: true,
            willPinBase: false,
            stage: 'commit-failed',
            attempts: instantAttempts,
          });
          return;
        }
        if (abandonIfDrifted('commit-ack')) return;
        if (launchContextRef.current?.startFrame === plan.frame) {
          const generation = Math.max(
            rotoPreviewBaseContentToken(),
            previewBasePort.getAppliedPreviewBaseContentToken() ?? 0,
          );
          loadCachedRotoReferenceFrame(
            plan.frame,
            previewBasePort,
            undefined,
            true,
            generation,
            compositePunch.bytes,
          );
          physicPaintVersion.value++;
        }
        setApplyMessage(AQUARELLE_LIFT_PERMANENT_MESSAGE);
        setApplyStatus('idle');
        setLastError(null);
        recordAquarelleRenderSplitEvent('lift-erase', {
          frame: plan.frame,
          trackId: plan.trackId,
          keyId: plan.keyId,
          scripted: true,
          willPinBase: false,
          stage: 'committed-instant',
          attempts: instantAttempts,
        });
        return;
      }
      // RASTER-ONLY: no script to replay — the punch IS the content.
      const commitSheet = sheet;
      if (!commitSheet) {
        publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
        revertAquarelleLiftPreview();
        return;
      }
      // Read the base AFTER the flush — that is what makes the punch use the
      // post-flush cache. A merge base only counts when it is this frame AND
      // this track (two tracks share frame numbers).
      const mergeBase = aquarelleMergeBaseRef.current;
      const pinnedBase = mergeBase && mergeBase.appFrame === plan.frame && mergeBase.trackId === plan.trackId
        ? mergeBase.base
        : null;
      // 261028-k03h: a placeholder carries no pixels, so it can never be the
      // punch source. The key payload is the last committed cache — but only a
      // FRESH session's sheet is empty, so the payload is the session base
      // exactly when no real pin exists.
      const sessionBase = hasUsableFrameBytes(pinnedBase, AQUARELLE_PLACEHOLDER_MAX_BYTES)
        ? pinnedBase
        : null;
      const payloadBase = sessionBase === null ? aquarelleKeyPayloadRef.current(plan.frame) : null;
      const displayBase = sessionBase === null && payloadBase === null
        ? findCachedRotoDisplayFrameRef.current(plan.frame)
        : null;
      // UAT 2026-11-18: bytes may be UNDEFINED on a reference-only record.
      const displayUsable = hasUsableFrameBytes(displayBase, AQUARELLE_PLACEHOLDER_MAX_BYTES);
      // 261028-k03d: the key payload is authoritative; the display frame can be
      // a stale placeholder right after a settle commit.
      const base = sessionBase
        ?? payloadBase
        ?? (displayUsable ? displayBase : pinnedBase ?? displayBase);
      if (!base || !base.bytes || base.bytes.length === 0) {
        publish(AQUARELLE_LIFT_NO_CACHE_REFUSAL);
        aquarelleResetSheetRef.current?.();
        revertAquarelleLiftPreview();
        return;
      }
      // 261028-k03e: the raster punch and the commit below are KEY-addressed
      // (layerId + trackId + appFrame + keyId captured before the await). They
      // must NOT be dropped by navigation: the user's erase had already landed
      // on the sheet, and abandoning here made the paint "come back" seconds
      // later when they left the frame. The transaction owns no frame-relative
      // side effect (261028-k03h dropped the display reload), so every await
      // below lands regardless of where the playhead moved.
      const punched = await punchTransmittanceBytes(base.bytes, size, dabs, {
        appFrame: plan.frame,
        shape,
      });
      if (!punched) {
        publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
        aquarelleResetSheetRef.current?.();
        revertAquarelleLiftPreview();
        return;
      }
      // Durable base: `willPinBase` replaces the raster this stroke pinned; a
      // surviving map entry still rewrites (deleted-stroke case). Punching
      // neither leaves the pre-erase raster pinned and the next Apply
      // resurrects the erased pixels.
      let punchedDurableBytes: Uint8Array | null = null;
      if (plan.willPinBase || aquarelleDurableBaseByKeyRef.current.has(plan.keyId)) {
        const durable = aquarelleDurableBaseByKeyRef.current.get(plan.keyId);
        const durableSource = plan.willPinBase ? punched.bytes : durable;
        if (durableSource === null) {
          // A known-empty base stays known-empty.
          punchedDurableBytes = null;
        } else if (plan.willPinBase) {
          // `durableSource` already IS the punched key payload D^K (the raster
          // this very stroke pinned, byte-identical to the punch base).
          // Punching it again would write D^(K^2); the map must hold D^K.
          punchedDurableBytes = punched.bytes;
        } else if (durableSource === undefined) {
          // The gate above means the map HAS the entry; a missing one here is
          // the reopened-unknown-base case, never a punchable source.
          publish(AQUARELLE_LIFT_UNKNOWN_BASE_REFUSAL);
          aquarelleResetSheetRef.current?.();
          revertAquarelleLiftPreview();
          return;
        } else {
          // KEY-addressed like the raster punch above: navigation never drops
          // a durable rewrite whose bytes were already derived.
          const durablePunch = await punchTransmittanceBytes(durableSource, size, dabs, {
            appFrame: plan.frame,
            shape,
          });
          if (!durablePunch) {
            // IN-04: the base is KNOWN here — a punch/codec failure must not be
            // diagnosed as an unknown base.
            publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
            aquarelleResetSheetRef.current?.();
            revertAquarelleLiftPreview();
            return;
          }
          punchedDurableBytes = durablePunch.bytes;
        }
      }
      // Pin the session base BEFORE the await: a settle capture enqueued while
      // the punch/commit is in flight would otherwise merge over the PRE-erase
      // base and land old bytes after this erase. The pin is session state, not
      // the durable store; a failed commit restores it below.
      previousMergeBase = aquarelleMergeBaseRef.current;
      mergeBasePinned = true;
      aquarelleMergeBaseRef.current = {
        appFrame: plan.frame,
        trackId: plan.trackId,
        base: { frameIndex: 0, appFrame: plan.frame, bytes: punched.bytes, width: size.width, height: size.height },
      };
      // The durable base and the key payload land only after acknowledgement.
      // 261028-k03c D7: the automatic settle capture of this same (track,
      // frame) can race the transaction (`lease-or-settlement-rejected`,
      // `changed:false`). One retry recomputes against the pinned merge base;
      // the diagnostic carries the attempt count.
      const commit = async () => rotoPersistenceRef.current.captureLivePixels({
        layerId: launch.layerId,
        trackId: plan.trackId,
        appFrame: plan.frame,
        liveAlphaCanvas: commitSheet,
        cachedBase: null,
        baseCanvas: punched.canvas,
        mergeBlend: 'pigment-alpha',
        size,
      });
      let attempts = 1;
      let ok = await commit();
      if (!ok) {
        attempts = 2;
        ok = await commit();
      }
      if (!ok) {
        aquarelleMergeBaseRef.current = previousMergeBase;
        aquarelleResetSheetRef.current?.();
        revertAquarelleLiftPreview();
        if (launchContextRef.current?.startFrame === plan.frame) publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
        recordAquarelleRenderSplitEvent('lift-erase', {
          frame: plan.frame,
          trackId: plan.trackId,
          keyId: plan.keyId,
          scripted: false,
          willPinBase: plan.willPinBase,
          stage: 'commit-failed',
          attempts,
        });
        return;
      }
      // The session pin is already in place; the durable base map is the one
      // post-acknowledgement write (a stroke-pinned pre-erase raster becomes
      // D^K), and the key payload is the transaction above.
      //
      // CR-01: this particular write is KEY-addressed — its bytes were derived
      // before the commit await while (frame, track) was still the live target,
      // and skipping it after a navigation would resurrect the erased pixels on
      // the next Apply (WR-02's failure mode). Every FRAME/TRACK-relative side
      // effect below IS drift-gated instead.
      if (plan.willPinBase || aquarelleDurableBaseByKeyRef.current.has(plan.keyId)) {
        aquarelleDurableBaseByKeyRef.current.set(plan.keyId, punchedDurableBytes);
        // 261028-k03c D7: `markDirty` no-ops on an unchanged content
        // signature, so the revision bump is the load-bearing write — it is
        // what makes the punched key payload survive leave/return and reopen.
        bumpAquarelleStrokesRevision();
        studioScriptSnapshot.markDirty();
      }
      if (abandonIfDrifted('commit-ack')) return;
      // 261028-k03h (UAT): NO DISPLAY RELOAD. The live preview already punched
      // these exact dabs into the visible base, so the erase ON SCREEN is the
      // committed result — a reload re-decodes the whole frame for nothing and
      // reads as a re-render. This is exactly how painting on a raster key
      // behaves: the sheet keeps the result, the commit stores it, and the
      // next navigation loads the committed bytes.
      // D4: a pixel-only erase is permanent. This covers `willPinBase` too —
      // the base punch never replays, even though the event does.
      setApplyMessage(AQUARELLE_LIFT_PERMANENT_MESSAGE);
      setApplyStatus('idle');
      setLastError(null);
      recordAquarelleRenderSplitEvent('lift-erase', {
        frame: plan.frame,
        trackId: plan.trackId,
        keyId: plan.keyId,
        scripted: false,
        willPinBase: plan.willPinBase,
        stage: 'committed',
        attempts,
      });
    } catch {
      if (mergeBasePinned) aquarelleMergeBaseRef.current = previousMergeBase;
      revertAquarelleLiftPreview();
      publish(AQUARELLE_LIFT_FAILURE_MESSAGE);
    } finally {
      finish();
    }
  }, []);
  // 61-15 (G-1/G-2): a vector stroke paints no engine dabs — its only pixels
  // are this re-bake. ONE in-flight latch; Draft defers the engine re-render
  // exactly like a stroke Move. A failure owns the capsule and the refusal
  // flag, so no other surface clears a message this seam published.
  const bakeAquarelleVectorCommit = useCallback(async (): Promise<boolean> => {
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    if (resolveVectorCommitRoute({ draft: draftMode.peek() }) === 'defer-pixels') {
      // The committed script IS the edit; the sheet keeps its last rendered
      // pixels until the ONE Draft settle.
      setDraftPixelsDirty(true);
      return true;
    }
    return runAquarelleScriptRebake({
      isInFlight: isAquarelleScriptEditInFlight,
      beginInFlight: () => setAquarelleScriptEditInFlight(true),
      endInFlight: () => setAquarelleScriptEditInFlight(false),
      resetSheet: () => aquarelleResetSheetRef.current?.(),
      applyTimeline: () => rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame)),
      onSuccess: () => {
        setLastError(null);
        clearOwnedScriptApplyRefusal();
      },
      onFailure: () => {
        const error = rotoScript.error.peek();
        const message = buildRotoScriptApplyRefusalMessage(error)
          ?? error?.message
          // A draw restored nothing: the record landed, only the sheet did
          // not refresh, so the move's "stroke was restored" copy would lie.
          ?? 'Could not re-apply the watercolor script — the vector path was recorded but the sheet did not refresh.';
        setLastError(message);
        setApplyMessage(message);
        setApplyStatus('error');
        scriptApplyRefusalOwnedRef.current = true;
      },
    });
  }, [rotoScript, setLastError, setApplyMessage, setApplyStatus, clearOwnedScriptApplyRefusal]);
  // 61 UAT ("the second vector is empty"): a vector commit's ONLY pixels are
  // that re-bake, and `runAquarelleScriptRebake` refuses while another script
  // edit owns the sheet. Dropping the refusal leaves the stroke in the script
  // and nowhere on the sheet — and with Draft off nothing else ever re-applies
  // it. A refused commit is therefore QUEUED, never lost: the drain effect
  // re-runs the exact bake the moment the sheet is free.
  const vectorCommitBakePendingRef = useRef(false);
  const vectorCommitBakeBlocked = useCallback(
    () => isAquarelleScriptEditInFlight()
      || rotoScript.applying.peek()
      || rotoScript.mutationLocked.peek(),
    [rotoScript],
  );
  const drainVectorCommitBake = useCallback(() => {
    if (!vectorCommitBakePendingRef.current) return;
    if (vectorCommitBakeBlocked()) return;
    vectorCommitBakePendingRef.current = false;
    void bakeAquarelleVectorCommit().then((baked) => {
      // A false here is a GENUINE apply failure (the refusal case was filtered
      // by the blocked check above), so it must not re-arm: retrying a failing
      // apply on every latch edge would loop. The capsule was already
      // published; the stale-sheet invariant covers the later settle.
      if (!baked) setDraftPixelsDirty(true);
    });
  }, [bakeAquarelleVectorCommit, vectorCommitBakeBlocked]);
  useEffect(() => {
    // ONE reactive edge per latch transition: the revision covers the shared
    // in-flight boolean, the two signals cover the script controller. No
    // polling and no timer — a drain that finds the sheet still busy simply
    // waits for the next edge.
    const dispose = effect(() => {
      void aquarelleScriptEditInFlightRevision.value;
      void rotoScript.applying.value;
      void rotoScript.mutationLocked.value;
      drainVectorCommitBake();
    });
    return dispose;
  }, [drainVectorCommitBake, rotoScript]);
  // LIVE-SEED PARITY (post-UAT 2026-11-21): the layer's capture-phase
  // pointerdown asks for the stroke's mutation id BEFORE the engine's first
  // dab, seeds the live engine from it, and this draw is then consumed by the
  // stroke-end acceptance below. One id, one seed: the live texture and every
  // later re-bake of this stroke run the same bristle stream.
  const handleAquarelleStrokeWillStart = useCallback((): number => {
    const mutationId = paintMutationLedger.allocateMutationId();
    aquarellePendingStrokeMutationIdRef.current = mutationId;
    // quick 261212-p1x (D-03): one clone per stroke, drawn app-side HERE —
    // before the engine's first dab (the layer re-applies the live config
    // right after this call, binding the clone). A vector commit never calls
    // this hook, so allocation stays paint-pointerdown-only.
    allocateAquarelleStrokeClone();
    return mutationId;
  }, [paintMutationLedger]);
  const handleAquarelleStrokeEnd = useCallback((stroke: AquarelleStroke) => {
    // LIVE-SEED PARITY: consume the pointerdown draw. A vector commit has no
    // engine pointerdown of its own (the overlay owns the gesture) and simply
    // receives whatever was pending — or a fresh allocation.
    const reservedMutationId = aquarellePendingStrokeMutationIdRef.current;
    aquarellePendingStrokeMutationIdRef.current = null;
    // quick 261212-p1x: the stroke's clone dies with the pointerdown
    // reservation — the stroke object was built from the snapshot BEFORE this
    // handler ran, so the recorded textureId is the clone, and the next
    // stroke re-rolls.
    clearAquarelleStrokeClone();
    // 3.6 (261027-klx): the app-owned ledger allocates the id and emits the
    // completion SYNCHRONOUSLY — no engine, no rasterization and no pending
    // finalization stands between acceptance and completion.
    // 261027-k6j — Script Off is pixels-only: the pre-script durable base is
    // only meaningful for a script that is about to start, so it is not
    // pinned. ONE peeked read per stroke drives both this pin and the script
    // write below, so the two decisions can never disagree.
    // 261026 ordinary-key durable base: pin the key's PRE-SCRIPT cache BEFORE
    // the first event lands — this is the only moment the display still holds
    // the scriptless paint the later multiply composite must preserve. The
    // recorder is a no-op when an entry exists or the frame is not an ordinary
    // key (group frames derive their base from the source key).
    //
    // 261028-k03 D2: the preflight runs BEFORE the pin and the record so a
    // refused lift leaves no event and no half-written base. The record stays
    // SYNCHRONOUS so a re-bake sees the lift in order.
    // 261028-k03h: this gesture's ENGINE dabs — taken ONCE, before any refusal
    // path, so a refused lift can never leak its dab stream into a later one.
    const liftGestureDabs = stroke.tool === 'lift'
      ? aquarelleLiftGestureDabsRef.current.splice(0)
      : [];
    if (stroke.tool === 'lift') {
      // 261028-k03b: the gesture is over; the painted preview stays until the
      // commit/re-bake replaces it. The per-stroke plan cache must not leak.
      aquarelleLiftPreviewPlanRef.current = null;
      endAquarelleLiftPreview();
    }
    const liftPlan = stroke.tool === 'lift'
      ? planAquarelleLiftErase(launchContextRef.current?.startFrame ?? 0)
      : null;
    if (liftPlan?.kind === 'refuse') {
      // 261028-k03e: the engine already erased the LIVE SHEET during the
      // gesture. A refusal must undo that local erase, or the next settle /
      // frame-leave capture commits it as the frame's pixels while the script
      // still holds the paint — the exact drift that made every later base
      // recovery fail and blanked the frame.
      aquarelleResetSheetRef.current?.();
      revertAquarelleLiftPreview();
      setApplyMessage(liftPlan.message);
      setApplyStatus('error');
      setLastError(liftPlan.message);
      return;
    }
    // 61-15 (G-1/G-2): a vector stroke paints no engine dabs — with Script
    // Off the path would become neither pixels nor script, so it would
    // silently vanish (the recorder's silent drop). Refuse it with fixed
    // copy BEFORE the ledger allocates. No sheet reset: the commit painted
    // nothing, and a reset here would erase the live frame.
    if (isVectorAquarelleStroke(stroke) && !aquarelleScriptRecordingEnabled.peek()) {
      setApplyMessage(VECTOR_PATH_SCRIPT_OFF_MESSAGE);
      setApplyStatus('error');
      setLastError(VECTOR_PATH_SCRIPT_OFF_MESSAGE);
      return;
    }
    const scriptRecordingOn = aquarelleScriptRecordingEnabled.peek();
    // 261028-k03f: a Lift on a frame whose script cannot PAINT it is a RASTER
    // operation. Recording it would make the NEXT lift script-authoritative,
    // and a lift-only bake publishes a blank sheet over the raster pixels (UAT:
    // the paint cache was wiped one second after the erase). A raster lift
    // pins nothing and records nothing — the punch IS its content.
    const liftIsScriptOwned = liftPlan?.kind === 'erase' && liftPlan.scripted;
    const recordsScript = scriptRecordingOn && (stroke.tool !== 'lift' || liftIsScriptOwned);
    // 261028-k03c D4: a recoverBase lift must NOT pin — for a pre-scripted
    // frame that pin can only refuse with `script-already-present` (the UAT
    // evidence); the recovery arm seeds the map with the validated base.
    if (recordsScript && !(liftPlan?.kind === 'erase' && liftPlan.recoverBase)) {
      recordAquarelleOrdinaryDurableBaseRef.current(launchContextRef.current?.startFrame ?? 0);
    }
    // 261028-k03 D2: the pin can refuse (payload/record unavailable) and leave
    // the base UNKNOWN. Never record a lift whose durable base cannot be
    // punched — refuse before the record, so nothing half-written survives.
    // 261028-k03c D4: a recoverBase plan bypasses ONLY this guard; its base is
    // recovered, validated and punched by the transaction itself.
    if (liftPlan?.kind === 'erase' && !liftPlan.recoverBase && liftPlan.willPinBase
      && !aquarelleDurableBaseByKeyRef.current.has(liftPlan.keyId)) {
      // 261028-k03e: same leak as the plan refusal — undo the engine's local
      // erase so it can never be captured as the key's pixels.
      aquarelleResetSheetRef.current?.();
      revertAquarelleLiftPreview();
      setApplyMessage(AQUARELLE_LIFT_UNKNOWN_BASE_REFUSAL);
      setApplyStatus('error');
      setLastError(AQUARELLE_LIFT_UNKNOWN_BASE_REFUSAL);
      return;
    }
    const paintStroke = aquarelleStrokeToPaintStroke(stroke, { width: canvasWidth, height: canvasHeight });
    try {
      const mutationId = paintMutationLedger.allocateStrokeMutation(
        { primary: paintStroke },
        undefined,
        reservedMutationId ?? undefined,
      );
      aquarelleStrokeMutationIdsRef.current.set(stroke, mutationId);
      // 261027: stamp the OWNING KEY with the stroke. A frame number is not
      // identity — a deleted key's strokes must never seed the key that
      // later occupies the same frame. 261027 UAT round 7: resolve against
      // the LIVE ACTIVE track (the paint target), never the possibly-lagging
      // snapshot binding — a null anchor is unrecoverable on restore.
      const anchorLaunch = launchContextRef.current;
      const anchorFrame = anchorLaunch?.startFrame ?? 0;
      // 261027 UAT round 8: the stroke belongs to the track whose SESSION it
      // was painted into. The live document id can already point elsewhere (a
      // desynced track switch) — anchoring to it stamped one track's strokes
      // with the other track's key, which the restore then had to drop.
      const sessionTrackId = aquarelleSessionTrackIdRef.current ?? studioActiveTrackId();
      if (anchorLaunch && sessionTrackId !== studioActiveTrackId()) {
        recordAquarelleRenderSplitEvent('session-track-mismatch', {
          stage: 'stroke-end',
          documentTrackId: studioActiveTrackId(),
          sessionTrackId,
          appFrame: anchorFrame,
        });
      }
      const capturedKeyId = anchorLaunch && sessionTrackId.length > 0
        ? physicPaintStore.getRotoRealKeyRecordByAppFrame(
            anchorLaunch.layerId,
            sessionTrackId,
            anchorFrame,
          )?.keyId ?? null
        : null;
      recordAquarelleStrokeWhenEnabled(recordsScript, mutationId, { ...stroke, mutationId }, capturedKeyId);
      // The sheet now holds paint that no queue can see until it is captured;
      // the close/save flush gate reads this flag.
      aquarelleSheetHasPaintRef.current = true;
      // quick-261025-awl (D-02/D-03): the first recorded stroke makes Water
      // color the frame's owner — republish so the Brush slot locks.
      applyFrameModuleState(launchContextRef.current?.startFrame ?? 0);
      // 261028-k03 D2: the record above is synchronous and ordered; the punch
      // is async and owns only the pixel side. It never re-records.
      if (liftPlan?.kind === 'erase') void runAquarelleLiftErase(liftPlan, stroke, liftGestureDabs);
      // 61-15 (G-1/G-2): the vector commit's pixels exist only in this
      // re-bake (the commit painted no engine dabs). Tailed after the record
      // so the timeline already contains this exact stroke; a failed record
      // throws into the catch and never bakes.
      // 61-26 (WR-03): the bake's boolean is the only proof those pixels
      // exist. A false here means an in-flight re-bake refused without a
      // terminal callback — the stroke is in the script and nowhere on the
      // sheet. Arm the stale-sheet invariant; the ONE Draft settle is the
      // only route that re-applies the whole frame. Never publish: the
      // gesture DID commit, and the apply-refusal ownership is not ours.
      if (isVectorAquarelleStroke(stroke)) {
        if (vectorCommitBakeBlocked()) {
          // The sheet is owned by another script edit: QUEUE the pixels. The
          // drain effect re-runs the exact bake on the next latch edge.
          vectorCommitBakePendingRef.current = true;
          setDraftPixelsDirty(true);
        } else {
          void bakeAquarelleVectorCommit().then((baked) => {
            if (!baked) setDraftPixelsDirty(true);
          });
        }
      }
    } catch {
      // A malformed recorded stroke must not kill the live surface — drop it.
    }
  }, [bakeAquarelleVectorCommit, vectorCommitBakeBlocked, applyFrameModuleState, recordAquarelleStrokeWhenEnabled, canvasWidth, canvasHeight, paintMutationLedger]);
  const handleAquarelleStrokeSettled = useCallback((stroke: AquarelleStroke, ticks: number) => {
    const mutationId = aquarelleStrokeMutationIdsRef.current.get(stroke);
    if (mutationId !== undefined) setAquarelleStrokeDiffusionFrames(mutationId, ticks);
  }, []);

  // 261022-pim / 261024-mz5: Alt+click delete of the whole selection. The
  // strokes leave the recorded script, the live sheet resets, and the whole
  // current-frame script re-applies through the shared Apply pipeline (same
  // bake, pill, publish, display reconcile). Guards are peek-only: the
  // handler must not subscribe the Studio body.
  const handleAquarelleDeleteStrokes = useCallback((ids: readonly number[]) => {
    // A delete that vanishes without a word is the one outcome this flow must
    // never produce, so every refusal below names its reason in the capsule.
    const refuseDelete = (reason: string) => {
      setLastError(reason);
      setApplyMessage(reason);
      setApplyStatus('error');
      scriptApplyRefusalOwnedRef.current = true;
    };
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    if (isPhysicalMutationLocked()) {
      refuseDelete('Delete blocked — the frame is locked while another edit is in flight.');
      return;
    }
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) {
      refuseDelete('Delete blocked — a script apply is still running.');
      return;
    }
    if (rotoTimelineModel.currentCell.peek().kind !== 'real') {
      refuseDelete(`Delete blocked — frame ${playFrame} is not a real key.`);
      return;
    }
    if (isAquarelleDeleteInFlight()) {
      refuseDelete('Delete blocked — a delete is already in progress.');
      return;
    }
    // Stale ids never leak across frames: keep only live strokes of the
    // current edit frame before the batch edit.
    const frameIds = aquarelleStrokesOnFrame(ids, playFrame);
    if (frameIds.length === 0) {
      refuseDelete(`Delete blocked — no selected stroke belongs to edit frame ${playFrame}.`);
      return;
    }
    // 261130 (studio-delete-stroke-reappear): the shared edit gate opens
    // BEFORE the durable-base recovery, so the whole delete — recovery
    // included — is single-flight.
    setAquarelleDeleteInFlight(true);
    void (async () => {
      let draft = false;
      let selectWasOn = false;
      try {
        // The recorded timeline IS the script: replay it directly so a delete
        // keeps working after an Apply refresh clears the engine guide strokes.
        //
        // 261028-k03d / 261130: recover a legacy key's missing durable base
        // BEFORE the edit changes the script. The recovery inverts the key
        // payload against a bake of the CURRENT timeline; run after the delete
        // already removed the strokes, the deleted pigment becomes a forged
        // base — and with every stroke gone the whole pre-delete payload is
        // pinned as the base. The publish then composites the strokes back
        // while the live sheet shows them gone.
        const baseOk = await ensureAquarelleDurableBaseRef.current(playFrame);
        // The recovery can run for seconds and the ids belong to `playFrame`:
        // a navigated frame drops the delete instead of editing another one.
        if (launchContextRef.current?.startFrame !== playFrame) return;
        // An unprovable base would fail the publish closed only AFTER the
        // sheet was reset and baked over a script the failure tail then rolls
        // back — refuse now, while the script and the sheet are intact.
        if (!baseOk) {
          setLastError(AQUARELLE_LIFT_UNKNOWN_BASE_REFUSAL);
          setApplyMessage(AQUARELLE_LIFT_UNKNOWN_BASE_REFUSAL);
          setApplyStatus('error');
          scriptApplyRefusalOwnedRef.current = true;
          return;
        }
        // 261101-o2m (WR-03): the mode reads happen AFTER the await — the
        // recovery bake can run long enough for Draft to change.
        draft = draftMode.peek();
        // 261101-o2m (WR-02): deleting the LAST stroke auto-closes the sheet,
        // and that close exit settles while THIS handler owns the shared
        // in-flight flag — the settle refuses and the `finally` retries it.
        // Remember the surface state so the retry can tell "closed by this
        // delete" from "still open".
        selectWasOn = aquarelleSelectMode.peek();
        // One delete = one edit with before/after script snapshots. The ledger
        // records it only after the re-bake succeeds (Task 3).
        // 261130: this handler already opened the shared edit gate for the
        // durable-base recovery above, so the begin must not reject its own gate.
        const editId = beginAquarelleDeleteEdit(frameIds, { ownsEditGate: true });
        if (editId === null) {
          refuseDelete('Delete blocked — the recorded script did not accept the stroke removal.');
          return;
        }
        // 261101-o2m (WR-02): the begin ALREADY mutated the script (and may
        // have closed the sheet). Mark the divergence dirty SYNCHRONOUSLY with
        // the commit — the close exit's settle is refused by the gate held
        // since the gesture, and the `finally` retries it once it clears.
        if (draft) setDraftPixelsDirty(true);
        // 261101-o2m (WR-03): re-read the mode after the recovery — when
        // Draft is no longer ON this falls through to the Live path below
        // instead of leaving stale pixels behind a Draft-OFF switch.
        if (draft && draftMode.peek()) {
          // The script commit above IS the edit — the engine re-render is
          // deferred to the ONE settle. Record exactly like the Live success
          // tail and keep the owner law the Live tail applies; no reset, no
          // apply, no rollback. (The dirty flag is already set above; the
          // compare-then-write call also covers a Draft that turned ON during
          // the await, where the entry read was false.)
          rotoMoveHistory.recordAquarelleScriptEdit(editId);
          setDraftPixelsDirty(true);
          setLastError(null);
          clearOwnedScriptApplyRefusal();
          applyFrameModuleState(playFrame);
          return;
        }
        aquarelleResetSheetRef.current?.();
        const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
        if (ok) {
          rotoMoveHistory.recordAquarelleScriptEdit(editId);
          setLastError(null);
          clearOwnedScriptApplyRefusal();
          // 261101-o2m (WR-03) belt: the entry mark is reconciled — this Live
          // path re-rendered the pixels, so they are current again.
          if (draft) setDraftPixelsDirty(false);
          // quick-261025-awl (D-02/D-03): deleting the last stroke clears the
          // owner and unlocks both modules.
          applyFrameModuleState(playFrame);
          return;
        }
        // Failed re-bake: put the pre-delete script back exactly so the next
        // Apply cannot bake a script the sheet never showed.
        restoreAquarelleEditSnapshot(editId, 'undo');
        const error = rotoScript.error.peek();
        // The apply controller has silent refusal paths (busy, stale launch)
        // that leave `error` null. Surface a message anyway — a delete that
        // vanishes without a word is the one outcome this flow must never
        // produce.
        const message = buildRotoScriptApplyRefusalMessage(error)
          ?? error?.message
          ?? 'Could not re-apply the watercolor script — the stroke was restored.';
        setLastError(message);
        setApplyMessage(message);
        setApplyStatus('error');
        scriptApplyRefusalOwnedRef.current = true;
      } finally {
        setAquarelleDeleteInFlight(false);
        // 261101-o2m (WR-02): the last-stroke delete auto-closed the sheet and
        // its dialog-close exit was refused by the in-flight flag this handler
        // had just set. Re-run that exit now that the flag is down — the ONE
        // recompute — so the delete can never strand `draftMode` ON over dirty
        // pixels behind a closed sheet (switch unreachable, autosave and the
        // script snapshot deferred, window close refused).
        if (draft && selectWasOn && !aquarelleSelectMode.peek()) {
          void settleDraftScript().catch((error) => {
            console.error('[PhysicsPaintStudio] Draft settle after the last-stroke delete failed:', error);
          });
        }
      }
    })();
  }, [
    applyFrameModuleState,
    isPhysicalMutationLocked,
    rotoScript,
    rotoTimelineModel,
    // The hook returns a fresh wrapper each render; its recorder is the
    // stable useCallback — depend on it, never the wrapper object.
    rotoMoveHistory.recordAquarelleScriptEdit,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
    settleDraftScript,
  ]);

  // quick 261217-s2u (D-05): per-key photo designation. The frame's events
  // carry the key the photo was painted on; the modal's "Document photo" row
  // designates the document Photo Reference explicitly (sentinel 0).
  const handleDesignatePhotoObject = useCallback((photoId: number | null) => {
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    const events = getAquarellePhotoEventsForFrame(playFrame);
    const keyId = events[0]?.keyId ?? null;
    if (keyId === null) return;
    // null = the modal's "Document photo" row: the EXPLICIT document choice
    // (sentinel 0), never a plain clear — with no designation the colour
    // reference defaults to the frame's photo placement.
    designateAquarellePhoto(keyId, photoId === null ? DOCUMENT_PHOTO_DESIGNATION : photoId);
  }, []);

  // quick 261217-s2u: delete one photo placement from the frame's timeline —
  // the stroke delete's guards and shared Apply pipeline: durable base first,
  // remove + clear the designation + reset the sheet, re-apply the frame's
  // timeline, restore the removed event when the apply refuses.
  const handleDeletePhotoPlacement = useCallback((photoId: number) => {
    const refuseDelete = (reason: string) => {
      setLastError(reason);
      setApplyMessage(reason);
      setApplyStatus('error');
      scriptApplyRefusalOwnedRef.current = true;
    };
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    if (isPhysicalMutationLocked()) {
      refuseDelete('Delete blocked — the frame is locked while another edit is in flight.');
      return;
    }
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) {
      refuseDelete('Delete blocked — a script apply is still running.');
      return;
    }
    if (rotoTimelineModel.currentCell.peek().kind !== 'real') {
      refuseDelete(`Delete blocked — frame ${playFrame} is not a real key.`);
      return;
    }
    if (isAquarelleDeleteInFlight()) {
      refuseDelete('Delete blocked — a delete is already in progress.');
      return;
    }
    const photoEvent = getAquarellePhotoEventsForFrame(playFrame).find(
      (event) => event.photoId === photoId,
    );
    if (photoEvent === undefined) {
      refuseDelete(`Delete blocked — no photo placement matches photo ${photoId} on edit frame ${playFrame}.`);
      return;
    }
    setAquarelleDeleteInFlight(true);
    void (async () => {
      try {
        const baseOk = await ensureAquarelleDurableBaseRef.current(playFrame);
        if (!baseOk) {
          refuseDelete('Could not prepare the key for the edit — nothing changed.');
          return;
        }
        if ((launchContextRef.current?.startFrame ?? 0) !== playFrame) {
          refuseDelete('Delete blocked — the edit frame changed.');
          return;
        }
        const removed = removeAquarellePhotoPlacement(photoId);
        if (removed === null) {
          refuseDelete(`Delete blocked — no photo placement matches photo ${photoId} on edit frame ${playFrame}.`);
          return;
        }
        clearAquarellePhotoDesignation(photoId);
        aquarelleResetSheetRef.current?.();
        const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
        if (ok) {
          setLastError(null);
          clearOwnedScriptApplyRefusal();
          applyFrameModuleState(playFrame);
          return;
        }
        restoreAquarellePhotoPlacement(removed);
        const error = rotoScript.error.peek();
        const message = buildRotoScriptApplyRefusalMessage(error)
          ?? (error instanceof Error && error.message.length > 0 ? error.message : null)
          ?? 'Could not re-apply the watercolor script — the photo placement was restored.';
        refuseDelete(message);
      } finally {
        setAquarelleDeleteInFlight(false);
      }
    })();
  }, [
    applyFrameModuleState,
    isPhysicalMutationLocked,
    rotoScript,
    rotoTimelineModel,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
  ]);

  // 261022-tv1 / 261024-mz5: Cmd+drag stroke move of the whole selection. The
  // overlay wrote only the ghost drag signal during the gesture; this release
  // path translates every recorded stroke + its payload-timeline entry, resets
  // the sheet, and re-applies the current frame's script through the SAME
  // shared Apply pipeline as delete. One move + its re-bake = ONE
  // `aquarelle-script` ledger entry. Guards are peek-only: the handler must
  // not subscribe the Studio body.
  //
  // quick 261024-p5q: returns whether the re-bake succeeded so the Stroke
  // Settings dialog can advance its geometry session ONLY on a true result.
  const handleAquarelleMoveStrokes = useCallback(async (
    ids: readonly number[],
    dxPx: number,
    dyPx: number,
  ): Promise<boolean> => {
    if (isPhysicalMutationLocked()) return false;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return false;
    if (rotoTimelineModel.currentCell.peek().kind !== 'real') return false;
    if (isAquarelleScriptEditInFlight()) return false;
    // Stale ids never leak across frames: keep only live strokes of the
    // current edit frame before the batch edit.
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    const frameIds = aquarelleStrokesOnFrame(ids, playFrame);
    if (frameIds.length === 0) return false;
    recordAquarelleRenderSplitEvent('script-move-entry', {
      playFrame,
      requestedIds: ids.length,
      frameIds: frameIds.length,
      dxPx,
      dyPx,
    });
    // The delta crosses from canvas pixels to document UV exactly once.
    const delta = aquarelleEnginePixelDeltaToUv(
      { x: dxPx, y: dyPx },
      { width: canvasWidth, height: canvasHeight },
    );
    // One move = one edit with before/after script snapshots. The ledger
    // records it only after the re-bake succeeds.
    // 261028-k03d: recover a legacy key's missing durable base before the move
    // mutates the script (the pre-edit bake is what the inversion needs).
    await ensureAquarelleDurableBaseRef.current(playFrame);
    // 261101-o2m (WR-03): the Draft read must be AFTER the await, never
    // before it — the recovery bake can run long enough for an exit to settle
    // Draft OFF, and the stale `true` would then commit the edit, mark the
    // pixels dirty and skip the re-render, leaving Draft OFF over stale pixels
    // (the invariant at scriptStrokeEdition.ts:157-161). `.peek()` only — the
    // handler must not subscribe the Studio body.
    const draft = draftMode.peek();
    const editId = beginAquarelleMoveEdit(frameIds, delta.x, delta.y);
    if (editId === null) return false;
    // 261101-o2m (Draft): the script commit above IS the edit — the engine
    // re-render is deferred to the ONE settle, so the committed sheet keeps its
    // last rendered pixels. Record exactly like the Live success tail and mark
    // the pixels dirty; no in-flight flag (a Draft edit is synchronous), no
    // reset, no apply.
    if (draft) {
      rotoMoveHistory.recordAquarelleScriptEdit(editId);
      setDraftPixelsDirty(true);
      setLastError(null);
      clearOwnedScriptApplyRefusal();
      return true;
    }
    setAquarelleScriptEditInFlight(true);
    try {
      // The recorded timeline IS the script (same replay source as delete).
      aquarelleResetSheetRef.current?.();
      const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
      recordAquarelleRenderSplitEvent('script-move-result', {
        playFrame,
        ok,
        events: getAquarelleEventsForFrame(playFrame).length,
        error: ok ? null : rotoScript.error.peek()?.message ?? null,
      });
      if (ok) {
        rotoMoveHistory.recordAquarelleScriptEdit(editId);
        setLastError(null);
        clearOwnedScriptApplyRefusal();
        return true;
      }
      // Failed re-bake: put the pre-move script back exactly.
      restoreAquarelleEditSnapshot(editId, 'undo');
      const error = rotoScript.error.peek();
      const message = buildRotoScriptApplyRefusalMessage(error)
        ?? error?.message
        ?? 'Could not re-apply the watercolor script — the stroke was restored.';
      setLastError(message);
      setApplyMessage(message);
      setApplyStatus('error');
      scriptApplyRefusalOwnedRef.current = true;
      return false;
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
  }, [
    isPhysicalMutationLocked,
    rotoScript,
    rotoTimelineModel,
    // The hook returns a fresh wrapper each render; its recorder is the
    // stable useCallback — depend on it, never the wrapper object.
    rotoMoveHistory.recordAquarelleScriptEdit,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
    canvasWidth,
    canvasHeight,
  ]);

  // quick 261116-u63: Duplicate from the Stroke Settings List row / header.
  // One duplicate = ONE undoable edit (one before/after snapshot pair) and ONE
  // re-bake through the SAME shared Apply pipeline as delete/move. The ledger
  // records the edit only after the re-bake succeeds, and the builder never
  // moves the selection — this handler selects the clones on success only, so
  // a refused re-bake leaves the user's selection untouched. A Draft edit is
  // synchronous (no in-flight flag, no reset, no apply).
  //
  // 261130-qyg: the Alt+drag drop calls the SAME handler with a pixel delta;
  // the clones are born at source + that delta (one translated clone edit).
  // The list-row call site stays byte-identical — no delta, clones in place.
  const handleAquarelleDuplicateStrokes = useCallback(async (
    ids: readonly number[],
    deltaPx?: { readonly dxPx: number; readonly dyPx: number },
  ): Promise<boolean> => {
    if (isPhysicalMutationLocked()) return false;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return false;
    if (rotoTimelineModel.currentCell.peek().kind !== 'real') return false;
    if (isAquarelleScriptEditInFlight()) return false;
    // Stale ids never leak across frames: keep only live strokes of the
    // current edit frame before the batch edit.
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    const frameIds = aquarelleStrokesOnFrame(ids, playFrame);
    if (frameIds.length === 0) return false;
    // 261130-qyg: the pixel delta crosses to document UV exactly once, BEFORE
    // the await — the same seam as the move handler. Non-finite input resolves
    // to (0, 0) and the translate law then leaves the clone in place.
    const delta = deltaPx === undefined
      ? null
      : aquarelleEnginePixelDeltaToUv(
          { x: deltaPx.dxPx, y: deltaPx.dyPx },
          { width: canvasWidth, height: canvasHeight },
        );
    // 261028-k03d: recover the key's durable base BEFORE the clone mutates the
    // script, exactly like the delete/move paths.
    await ensureAquarelleDurableBaseRef.current(playFrame);
    // 261101-o2m (WR-03): the Draft read must be AFTER the await, never
    // before it. `.peek()` only — the handler must not subscribe the body.
    const draft = draftMode.peek();
    const keyId = resolveStudioScriptKeyIdForFrame(
      studioScriptSnapshotIdentityRef.current,
      playFrame,
    );
    // One duplicate = one edit with before/after script snapshots. An
    // allocator throw must leave the script untouched.
    let edit: AquarelleCloneEdit | null;
    try {
      edit = beginAquarelleCloneEdit(
        frameIds,
        (stroke) => paintMutationLedger.allocateStrokeMutation({
          primary: aquarelleStrokeToPaintStroke(stroke, {
            width: canvasWidth,
            height: canvasHeight,
          }),
        }),
        delta === null ? { keyId } : { keyId, translate: { dxUv: delta.x, dyUv: delta.y } },
      );
    } catch {
      return false;
    }
    if (edit === null) return false;
    // 261101-o2m (Draft): the script commit above IS the edit — the engine
    // re-render is deferred to the ONE settle. Record exactly like the Live
    // success tail; no in-flight flag, no reset, no apply, no rollback.
    if (draft) {
      setAquarelleStrokeSelection(edit.newIds);
      rotoMoveHistory.recordAquarelleScriptEdit(edit.editId);
      setDraftPixelsDirty(true);
      setLastError(null);
      clearOwnedScriptApplyRefusal();
      return true;
    }
    setAquarelleScriptEditInFlight(true);
    try {
      // The recorded timeline IS the script (same replay source as delete).
      aquarelleResetSheetRef.current?.();
      const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
      if (ok) {
        setAquarelleStrokeSelection(edit.newIds);
        rotoMoveHistory.recordAquarelleScriptEdit(edit.editId);
        setLastError(null);
        clearOwnedScriptApplyRefusal();
        return true;
      }
      // Failed re-bake: put the pre-duplicate script back exactly.
      restoreAquarelleEditSnapshot(edit.editId, 'undo');
      const error = rotoScript.error.peek();
      const message = buildRotoScriptApplyRefusalMessage(error)
        ?? error?.message
        ?? 'Could not re-apply the watercolor script — the stroke was restored.';
      setLastError(message);
      setApplyMessage(message);
      setApplyStatus('error');
      scriptApplyRefusalOwnedRef.current = true;
      return false;
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
  }, [
    isPhysicalMutationLocked,
    rotoScript,
    rotoTimelineModel,
    // The hook returns a fresh wrapper each render; its recorder is the
    // stable useCallback — depend on it, never the wrapper object.
    rotoMoveHistory.recordAquarelleScriptEdit,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
    canvasWidth,
    canvasHeight,
  ]);

  // quick 261024-p5q Task 2: intrinsic / color appearance of the selected
  // watercolor strokes. Same shape as the move handler: the recorded registry
  // is replaced (never mutated), the sheet is reset, and the current frame's
  // script is re-applied through the SAME shared Apply pipeline as
  // delete/move. One appearance batch + its re-bake = ONE `aquarelle-script`
  // ledger entry. Returns whether the re-bake succeeded so the Stroke Settings
  // dialog advances its drafts ONLY on a true result. Guards are peek-only: the
  // handler must not subscribe the Studio body.
  const handleAquarelleAppearanceStrokes = useCallback(async (
    ids: readonly number[],
    patch: ScriptStrokeAppearancePatch,
  ): Promise<boolean> => {
    if (isPhysicalMutationLocked()) return false;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return false;
    if (rotoTimelineModel.currentCell.peek().kind !== 'real') return false;
    if (isAquarelleScriptEditInFlight()) return false;
    // Stale ids never leak across frames: keep only live strokes of the
    // current edit frame before the batch edit.
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    const frameIds = aquarelleStrokesOnFrame(ids, playFrame);
    if (frameIds.length === 0) return false;
    // 261028-k03d: recover a legacy key's missing durable base before the edit.
    await ensureAquarelleDurableBaseRef.current(playFrame);
    // 261101-o2m (WR-03): read the Draft state AFTER the await — an exit that
    // settled Draft OFF during the recovery must take the Live path below.
    // `.peek()` only — the handler must not subscribe the Studio body.
    const draft = draftMode.peek();
    // One appearance batch = one edit with before/after script snapshots. The
    // ledger records it only after the re-bake succeeds.
    const editId = beginAquarelleAppearanceEdit(frameIds, patch);
    if (editId === null) return false;
    // 261101-o2m (Draft): the script commit IS the edit — record exactly like
    // the Live success tail, mark the pixels dirty, and skip the reset/apply.
    if (draft) {
      rotoMoveHistory.recordAquarelleScriptEdit(editId);
      setDraftPixelsDirty(true);
      setLastError(null);
      clearOwnedScriptApplyRefusal();
      return true;
    }
    setAquarelleScriptEditInFlight(true);
    try {
      // The recorded timeline IS the script (same replay source as delete).
      aquarelleResetSheetRef.current?.();
      const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
      if (ok) {
        rotoMoveHistory.recordAquarelleScriptEdit(editId);
        setLastError(null);
        clearOwnedScriptApplyRefusal();
        return true;
      }
      // Failed re-bake: put the pre-edit appearance back exactly.
      restoreAquarelleEditSnapshot(editId, 'undo');
      const error = rotoScript.error.peek();
      const message = buildRotoScriptApplyRefusalMessage(error)
        ?? error?.message
        ?? 'Could not re-apply the watercolor script — the stroke settings were restored.';
      setLastError(message);
      setApplyMessage(message);
      setApplyStatus('error');
      scriptApplyRefusalOwnedRef.current = true;
      return false;
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
  }, [
    isPhysicalMutationLocked,
    rotoScript,
    rotoTimelineModel,
    // The hook returns a fresh wrapper each render; its recorder is the
    // stable useCallback — depend on it, never the wrapper object.
    rotoMoveHistory.recordAquarelleScriptEdit,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
  ]);
  // 261024-p5q UAT: the early sidebar color-commit handler resolves this ref
  // at event time; assignment is a plain render-body ref write (port precedent).
  aquarelleAppearanceCommitRef.current = handleAquarelleAppearanceStrokes;
  // quick 261111-t74: the ONE selection appearance edit port. A plain
  // render-body write of a module variable (the ref above and
  // setScriptStrokeEditionPorts precedent — no signal, no subscription). It
  // forwards to the SAME appearance handler, so a selection brush change
  // inherits ONE undo entry, the shared re-bake and the shipped paint-seed
  // re-roll instead of opening a second edit path.
  setAquarelleSelectionEditPort({
    applyAppearance: (ids, patch) => handleAquarelleAppearanceStrokes(ids, patch),
  });

  // quick 261130-rvr: the Stroke Settings visibility eye. Same shape as the
  // appearance handler — one visibility batch + its re-bake = ONE
  // `aquarelle-script` ledger entry — but the commit seam is the visibility
  // wrapper, which sets/clears the `hidden` render marker WITHOUT re-rolling
  // the seed (showing a stroke replays its identical bytes). Guards are
  // peek-only: the handler must not subscribe the Studio body.
  const handleAquarelleVisibilityStrokes = useCallback(async (
    ids: readonly number[],
    hidden: boolean,
  ): Promise<boolean> => {
    if (isPhysicalMutationLocked()) return false;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return false;
    if (rotoTimelineModel.currentCell.peek().kind !== 'real') return false;
    if (isAquarelleScriptEditInFlight()) return false;
    // Stale ids never leak across frames: keep only live strokes of the
    // current edit frame before the batch edit.
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    const frameIds = aquarelleStrokesOnFrame(ids, playFrame);
    if (frameIds.length === 0) return false;
    // 261028-k03d: recover a legacy key's missing durable base before the edit.
    await ensureAquarelleDurableBaseRef.current(playFrame);
    // 261101-o2m (WR-03): read the Draft state AFTER the await — an exit that
    // settled Draft OFF during the recovery must take the Live path below.
    // `.peek()` only — the handler must not subscribe the Studio body.
    const draft = draftMode.peek();
    // One visibility batch = one edit with before/after script snapshots. The
    // ledger records it only after the re-bake succeeds.
    const editId = beginAquarelleVisibilityEdit(frameIds, hidden);
    if (editId === null) return false;
    // 261101-o2m (Draft): the script commit IS the edit — record exactly like
    // the Live success tail, mark the pixels dirty, and skip the reset/apply.
    if (draft) {
      rotoMoveHistory.recordAquarelleScriptEdit(editId);
      setDraftPixelsDirty(true);
      setLastError(null);
      clearOwnedScriptApplyRefusal();
      return true;
    }
    setAquarelleScriptEditInFlight(true);
    try {
      // The recorded timeline IS the script (same replay source as delete);
      // the apply seam filters the hidden strokes out of the render.
      aquarelleResetSheetRef.current?.();
      const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
      if (ok) {
        rotoMoveHistory.recordAquarelleScriptEdit(editId);
        setLastError(null);
        clearOwnedScriptApplyRefusal();
        return true;
      }
      // Failed re-bake: put the pre-edit visibility back exactly.
      restoreAquarelleEditSnapshot(editId, 'undo');
      const error = rotoScript.error.peek();
      const message = buildRotoScriptApplyRefusalMessage(error)
        ?? error?.message
        ?? 'Could not re-apply the watercolor script — the stroke visibility was restored.';
      setLastError(message);
      setApplyMessage(message);
      setApplyStatus('error');
      scriptApplyRefusalOwnedRef.current = true;
      return false;
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
  }, [
    isPhysicalMutationLocked,
    rotoScript,
    rotoTimelineModel,
    // The hook returns a fresh wrapper each render; its recorder is the
    // stable useCallback — depend on it, never the wrapper object.
    rotoMoveHistory.recordAquarelleScriptEdit,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
  ]);

  // 61-31 (G-20): the Paint tab's `Curve` row. Same shape as the render-mode
  // handler — one batch + its re-bake = ONE `aquarelle-script` ledger entry —
  // but the commit seam is the curve-mode wrapper, which replaces the
  // evaluation mode and re-samples the points in the SAME write; the authored
  // anchors and their handles are never rewritten. Guards are peek-only: the
  // handler must not subscribe the Studio body.
  const handleAquarelleCurveModeStrokes = useCallback(async (
    ids: readonly number[],
    mode: AquarelleCurveMode,
  ): Promise<boolean> => {
    if (isPhysicalMutationLocked()) return false;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return false;
    if (rotoTimelineModel.currentCell.peek().kind !== 'real') return false;
    if (isAquarelleScriptEditInFlight()) return false;
    // Stale ids never leak across frames: keep only live strokes of the
    // current edit frame before the batch edit.
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    const frameIds = aquarelleStrokesOnFrame(ids, playFrame);
    if (frameIds.length === 0) return false;
    // 261028-k03d: recover a legacy key's missing durable base before the edit.
    await ensureAquarelleDurableBaseRef.current(playFrame);
    // 261101-o2m (WR-03): read the Draft state AFTER the await.
    const draft = draftMode.peek();
    // One curve-mode batch = one edit with before/after script snapshots.
    const editId = beginAquarelleCurveModeEdit(frameIds, mode);
    if (editId === null) return false;
    if (draft) {
      rotoMoveHistory.recordAquarelleScriptEdit(editId);
      setDraftPixelsDirty(true);
      setLastError(null);
      clearOwnedScriptApplyRefusal();
      return true;
    }
    setAquarelleScriptEditInFlight(true);
    try {
      // The recorded timeline IS the script (same replay source as delete).
      aquarelleResetSheetRef.current?.();
      const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
      if (ok) {
        rotoMoveHistory.recordAquarelleScriptEdit(editId);
        setLastError(null);
        clearOwnedScriptApplyRefusal();
        return true;
      }
      // Failed re-bake: put the pre-edit curve mode back exactly.
      restoreAquarelleEditSnapshot(editId, 'undo');
      const error = rotoScript.error.peek();
      const message = buildRotoScriptApplyRefusalMessage(error)
        ?? error?.message
        ?? 'Could not re-apply the watercolor script — the curve mode was restored.';
      setLastError(message);
      setApplyMessage(message);
      setApplyStatus('error');
      scriptApplyRefusalOwnedRef.current = true;
      return false;
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
  }, [
    isPhysicalMutationLocked,
    rotoScript,
    rotoTimelineModel,
    // The hook returns a fresh wrapper each render; its recorder is the
    // stable useCallback — depend on it, never the wrapper object.
    rotoMoveHistory.recordAquarelleScriptEdit,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
  ]);

  // 261024-mz5 Task 3: corner-scale / top-rotate of the whole watercolor
  // selection. The overlay wrote only the live preview during the gesture; this
  // release path transforms every recorded stroke + its payload-timeline entry
  // in UV space, resets the sheet, and re-applies the current frame's script
  // through the SAME shared Apply pipeline as delete/move. One transform + its
  // re-bake = ONE `aquarelle-script` ledger entry. Guards are peek-only: the
  // handler must not subscribe the Studio body.
  //
  // quick 261024-p5q: returns whether the re-bake succeeded so the Stroke
  // Settings dialog advances its geometry session ONLY on a true result.
  const handleAquarelleTransformStrokes = useCallback(async (
    ids: readonly number[],
    transform: ScriptStrokeTransform,
  ): Promise<boolean> => {
    if (isPhysicalMutationLocked()) return false;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return false;
    if (rotoTimelineModel.currentCell.peek().kind !== 'real') return false;
    if (isAquarelleScriptEditInFlight()) return false;
    // Stale ids never leak across frames: keep only live strokes of the
    // current edit frame before the batch edit.
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    const frameIds = aquarelleStrokesOnFrame(ids, playFrame);
    if (frameIds.length === 0) return false;
    // The centre AND the scale anchor cross from canvas pixels to document UV
    // exactly once. uv y points UP, so the screen angle is NEGATED; scale is
    // sign-invariant. Uniform corner scale carries anchor == centre.
    const sheetSize = { width: canvasWidth, height: canvasHeight };
    const center = aquarelleEnginePixelToUv(
      { x: transform.centerX, y: transform.centerY },
      sheetSize,
    );
    const anchor = aquarelleEnginePixelToUv(
      { x: transform.anchorX, y: transform.anchorY },
      sheetSize,
    );
    // 261028-k03d: recover a legacy key's missing durable base before the edit.
    await ensureAquarelleDurableBaseRef.current(playFrame);
    // 261101-o2m (WR-03): read the Draft state AFTER the await — an exit that
    // settled Draft OFF during the recovery must take the Live path below.
    // `.peek()` only — the handler must not subscribe the Studio body.
    const draft = draftMode.peek();
    // One transform = one edit with before/after script snapshots. The ledger
    // records it only after the re-bake succeeds.
    const editId = beginAquarelleTransformEdit(frameIds, {
      kind: transform.kind,
      centerUvX: center.x,
      centerUvY: center.y,
      anchorUvX: anchor.x,
      anchorUvY: anchor.y,
      angleRad: -transform.angleRad,
      scaleX: transform.scaleX,
      scaleY: transform.scaleY,
    });
    if (editId === null) return false;
    // 261101-o2m (Draft): the script commit IS the edit — record exactly like
    // the Live success tail, mark the pixels dirty, and skip the reset/apply.
    if (draft) {
      rotoMoveHistory.recordAquarelleScriptEdit(editId);
      setDraftPixelsDirty(true);
      setLastError(null);
      clearOwnedScriptApplyRefusal();
      return true;
    }
    setAquarelleScriptEditInFlight(true);
    try {
      // The recorded timeline IS the script (same replay source as delete).
      aquarelleResetSheetRef.current?.();
      const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
      if (ok) {
        rotoMoveHistory.recordAquarelleScriptEdit(editId);
        setLastError(null);
        clearOwnedScriptApplyRefusal();
        return true;
      }
      // Failed re-bake: put the pre-transform script back exactly.
      restoreAquarelleEditSnapshot(editId, 'undo');
      const error = rotoScript.error.peek();
      const message = buildRotoScriptApplyRefusalMessage(error)
        ?? error?.message
        ?? 'Could not re-apply the watercolor script — the stroke was restored.';
      setLastError(message);
      setApplyMessage(message);
      setApplyStatus('error');
      scriptApplyRefusalOwnedRef.current = true;
      return false;
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
  }, [
    isPhysicalMutationLocked,
    rotoScript,
    rotoTimelineModel,
    // The hook returns a fresh wrapper each render; its recorder is the
    // stable useCallback — depend on it, never the wrapper object.
    rotoMoveHistory.recordAquarelleScriptEdit,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
    canvasWidth,
    canvasHeight,
  ]);

  // 261022-ujp: '<' / '>' stack step. The reorder swaps the recorded stroke
  // one payload position, resets the sheet, and re-applies the current frame's
  // script through the SAME shared Apply pipeline as delete/move. Reorder +
  // re-bake = ONE `aquarelle-script` ledger entry. Guards are peek-only and
  // mirror the move handler's order: the handler must not subscribe the Studio
  // body.
  const handleAquarelleStepStroke = useCallback((mutationId: number, direction: 'back' | 'forward') => {
    if (isPhysicalMutationLocked()) return;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return;
    if (rotoTimelineModel.currentCell.peek().kind !== 'real') return;
    if (isAquarelleScriptEditInFlight()) return;
    // 261101-o2m (Draft): a `.peek()` guard — the handler must not subscribe
    // the Studio body. No ensure exists on this Live path either: the entry
    // arm is what protects a reorder on a legacy key.
    const draft = draftMode.peek();
    const editId = beginAquarelleReorderEdit(mutationId, direction);
    if (editId === null) return;
    // 261101-o2m (Draft): the script commit IS the edit — record exactly like
    // the Live success tail, mark the pixels dirty, and skip the reset/apply.
    if (draft) {
      rotoMoveHistory.recordAquarelleScriptEdit(editId);
      setDraftPixelsDirty(true);
      setLastError(null);
      clearOwnedScriptApplyRefusal();
      return;
    }
    setAquarelleScriptEditInFlight(true);
    void (async () => {
      try {
        // The recorded timeline IS the script (same replay source as delete).
        const playFrame = launchContextRef.current?.startFrame ?? 0;
        aquarelleResetSheetRef.current?.();
        const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
        if (ok) {
          rotoMoveHistory.recordAquarelleScriptEdit(editId);
          setLastError(null);
          clearOwnedScriptApplyRefusal();
          return;
        }
        // Failed re-bake: put the pre-step order back exactly.
        restoreAquarelleEditSnapshot(editId, 'undo');
        const error = rotoScript.error.peek();
        const message = buildRotoScriptApplyRefusalMessage(error)
          ?? error?.message
          ?? 'Could not re-apply the watercolor script — the stroke order was restored.';
        setLastError(message);
        setApplyMessage(message);
        setApplyStatus('error');
        scriptApplyRefusalOwnedRef.current = true;
      } finally {
        setAquarelleScriptEditInFlight(false);
      }
    })();
  }, [
    isPhysicalMutationLocked,
    rotoScript,
    rotoTimelineModel,
    // The hook returns a fresh wrapper each render; its recorder is the
    // stable useCallback — depend on it, never the wrapper object.
    rotoMoveHistory.recordAquarelleScriptEdit,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
  ]);

  // 261024-vga: exact stack placement (1 = topmost) from the Stroke Settings
  // dialog. Same path as the stack step: one in-memory placement, a sheet
  // reset, and the SAME shared Apply pipeline. Placement + re-bake = ONE
  // `aquarelle-script` ledger entry. Guards are peek-only and mirror the step
  // handler's order: the handler must not subscribe the Studio body.
  const handleAquarellePlaceStroke = useCallback((mutationId: number, positionFromTop: number) => {
    if (isPhysicalMutationLocked()) return;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return;
    if (rotoTimelineModel.currentCell.peek().kind !== 'real') return;
    if (isAquarelleScriptEditInFlight()) return;
    // 261101-o2m (Draft): a `.peek()` guard — the handler must not subscribe
    // the Studio body. No ensure exists on this Live path either.
    const draft = draftMode.peek();
    const editId = beginAquarellePlaceEdit(mutationId, positionFromTop);
    if (editId === null) return;
    // 261101-o2m (Draft): the script commit IS the edit — record exactly like
    // the Live success tail, mark the pixels dirty, and skip the reset/apply.
    if (draft) {
      rotoMoveHistory.recordAquarelleScriptEdit(editId);
      setDraftPixelsDirty(true);
      setLastError(null);
      clearOwnedScriptApplyRefusal();
      return;
    }
    setAquarelleScriptEditInFlight(true);
    void (async () => {
      try {
        // The recorded timeline IS the script (same replay source as delete).
        const playFrame = launchContextRef.current?.startFrame ?? 0;
        aquarelleResetSheetRef.current?.();
        const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame));
        if (ok) {
          rotoMoveHistory.recordAquarelleScriptEdit(editId);
          setLastError(null);
          clearOwnedScriptApplyRefusal();
          return;
        }
        // Failed re-bake: put the pre-placement order back exactly.
        restoreAquarelleEditSnapshot(editId, 'undo');
        const error = rotoScript.error.peek();
        const message = buildRotoScriptApplyRefusalMessage(error)
          ?? error?.message
          ?? 'Could not re-apply the watercolor script — the stroke order was restored.';
        setLastError(message);
        setApplyMessage(message);
        setApplyStatus('error');
        scriptApplyRefusalOwnedRef.current = true;
      } finally {
        setAquarelleScriptEditInFlight(false);
      }
    })();
  }, [
    isPhysicalMutationLocked,
    rotoScript,
    rotoTimelineModel,
    // The hook returns a fresh wrapper each render; its recorder is the
    // stable useCallback — depend on it, never the wrapper object.
    rotoMoveHistory.recordAquarelleScriptEdit,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
  ]);

  // 261027-klx: Water color is the ONLY stroke-edition port. This is a
  // render-body write of a plain module variable (temporaryEraseDepsRef
  // precedent) — no signal, no subscription. The keyboard helpers resolve the
  // port whose surface is active, so rail gestures, Alt+click and Backspace can
  // never diverge.
  setScriptStrokeEditionPorts({
    watercolor: {
      isActive: () => activeModule.peek() === 'watercolor' && aquarelleSelectMode.peek(),
      ...aquarelleScriptStrokeEditionPort,
      deleteStrokes: (ids) => handleAquarelleDeleteStrokes(ids),
      moveStrokes: (ids, dxPx, dyPx) => handleAquarelleMoveStrokes(ids, dxPx, dyPx),
      transformStrokes: (ids, transform) => handleAquarelleTransformStrokes(ids, transform),
      stepStroke: (mutationId, direction) => handleAquarelleStepStroke(mutationId, direction),
    },
  });

  // 56-12 CACHE WRITE: the aquarelle sheet lands in the SAME WebP durability
  // class as engine-1 frames. Invoked by the live layer at stroke end, once Dry
  // has settled, and on frame-leave.
  //
  // The snapshot is resolved EAGERLY here (not deferred like engine-1's 52.1
  // factory). Aquarelle has no pending-finalization drain — exportCanvas is a
  // GPU readback — and the live layer calls this right before engine.clear().
  // A deferred factory would read the wiped sheet and commit empty.
  //
  // watercolor-clears-cached-paint: the sheet is frame-scoped opaque
  // transmittance and does NOT carry the key's earlier paint (engine-1 or a
  // prior aquarelle session). Merge it over the SESSION BASE (cache as of this
  // sheet's start) with MULTIPLY so the transmittance glazes the existing
  // paint. The base is snapshotted once per sheet — repeat captures (dry
  // settle + frame-leave) stay idempotent and never double-apply the sheet
  // onto a cache that already includes it.
  // (declared with the other promotion refs: the failure policy and the
  // accepted-key suppression both pin the merge base synchronously.)
  // aquarelle-cache-lost-on-return: the latest capture sequence per frame — a
  // retry only runs when no newer capture (new session, Dry, second leave)
  // has taken ownership of that frame's cache.
  const aquarelleCaptureSeqRef = useRef(0);
  const aquarelleLatestCaptureSeqByFrameRef = useRef<Map<number, number>>(new Map());
  const findCachedRotoDisplayFrameRef = useRef(findCachedRotoDisplayFrame);
  findCachedRotoDisplayFrameRef.current = findCachedRotoDisplayFrame;
  // 261026 ordinary-key durable base recorder. Called at the FIRST recorded
  // aquarelle stroke of a key, before the event lands. Only an ordinary key
  // needs it (group frames use the group source key). The probe records both
  // the success and the refusal so the next native run can tell them apart.
  recordAquarelleOrdinaryDurableBaseRef.current = (appFrame) => {
    const launch = launchContextRef.current;
    if (!launch) return;
    const document = physicPaintStore.getRotoPhysicalDocument(launch.layerId, studioActiveTrackId());
    if (!document) return;
    const target = classifyPhysicPaintRotoGroupFrameTarget({ document, appFrame });
    if (target.kind !== 'ordinary-key') return;
    if (aquarelleDurableBaseByKeyRef.current.has(target.keyId)) return;
    // A frame that already carries a STROKE script began it in an EARLIER
    // sheet session (this launch's first stroke always arrives with zero
    // strokes). Its current pixels are a flattened composite, not the
    // pre-script base — recording them would double the earlier strokes on
    // the next bake. Leave the base UNKNOWN: the script publish fails closed
    // instead.
    // 261028-k03g: Dry is a GLOBAL sheet action (D-15), not a key's script.
    // `getAquarelleEventsForFrame` returns every Dry event, so after the first
    // Dry of a session this guard refused EVERY new key and no base was ever
    // pinned again (render-split: 10/10 refusals for `script-already-present`
    // on a frame with zero strokes). Only a recorded stroke owns a frame.
    if (hasAquarelleScriptForFrame(appFrame)) {
      recordAquarelleRenderSplitEvent('durable-base-record', {
        appFrame,
        keyId: target.keyId,
        recorded: false,
        reason: 'script-already-present',
      });
      return;
    }
    // The key record payload IS the frame's displayed cache for an ordinary
    // key (getRotoPhysicalRenderSource returns this payload verbatim).
    const record = physicPaintStore.getRotoRealKeyRecord(launch.layerId, studioActiveTrackId(), target.keyId);
    let baseBytes: Uint8Array | null = null;
    try {
      baseBytes = record ? requirePhysicPaintRotoInlineBytes(record.payload) : null;
    } catch {
      baseBytes = null;
    }
    // 261028-k03g: a freshly pasted key can hold the engine's ~128-byte
    // transparent placeholder while its pixels are only in the display cache.
    // Pinning that placeholder as the pre-script base would erase the key's
    // raster on the next bake — never adopt a payload that holds no paint.
    let baseSource = 'pre-script-key-record';
    if (!baseBytes || baseBytes.length <= AQUARELLE_PLACEHOLDER_MAX_BYTES) {
      const display = findCachedRotoDisplayFrameRef.current(appFrame);
      if (display?.bytes && display.bytes.length > AQUARELLE_PLACEHOLDER_MAX_BYTES) {
        baseBytes = display.bytes;
        baseSource = 'pre-script-display';
      } else if (!aquarelleSheetHasPaintRef.current) {
        // 261028-k03h: NEITHER source holds pixels and this sheet has no
        // earlier paint — a freshly promoted blank key. The pre-script base is
        // provably EMPTY, so pin the known-empty entry instead of leaving it
        // UNKNOWN: refusing here sent every Lift/Move of that key into a
        // multi-second recovery that can fail closed (UAT round 3: "the lift
        // stroke disappears without removing paint", then Move refused with
        // durable-base-unknown).
        aquarelleDurableBaseByKeyRef.current.set(target.keyId, null);
        aquarelleRecoveredBaseKeyIdsRef.current.delete(target.keyId);
        bumpAquarelleStrokesRevision();
        studioScriptSnapshot.markDirty();
        recordAquarelleRenderSplitEvent('durable-base-record', {
          appFrame,
          keyId: target.keyId,
          recorded: true,
          source: 'known-empty',
        });
        return;
      } else {
        recordAquarelleRenderSplitEvent('durable-base-record', {
          appFrame,
          keyId: target.keyId,
          recorded: false,
          reason: record ? 'payload-unavailable' : 'record-unavailable',
        });
        return;
      }
    }
    const bytes = new Uint8Array(baseBytes);
    aquarelleDurableBaseByKeyRef.current.set(target.keyId, bytes);
    aquarelleRecoveredBaseKeyIdsRef.current.delete(target.keyId);
    recordAquarelleRenderSplitEvent('durable-base-record', {
      appFrame,
      keyId: target.keyId,
      recorded: true,
      source: baseSource,
    }, { baseInk: bytes });
    recordAquarelleAlphaProof('durable-base-alpha', {
      appFrame,
      keyId: target.keyId,
    }, { base: bytes }, undefined, { dumpPng: true });
  };
  const handleAquarelleCaptureFrame = useCallback((playFrame: number, snapshot: () => HTMLCanvasElement | null, captureTrackId?: string) => {
    const launch = launchContextRef.current;
    if (!launch) {
      recordAquarelleRenderSplitEvent('studio-capture-entry', { playFrame, stage: 'no-launch' });
      return;
    }
    // The snapshot must stay EAGER: the live layer clears the sheet on frame
    // leave, so a deferred read would commit empty. Awaiting the promotion
    // below therefore happens AFTER the copy.
    const liveAlphaCanvas = snapshot();
    if (!liveAlphaCanvas) {
      recordAquarelleRenderSplitEvent('studio-capture-entry', {
        playFrame,
        operationId: launch.operationId,
        stage: 'snapshot-unavailable',
      });
      return;
    }
    // Phase 64 (Spike 001) / 2026-11-21: the capture consumes the stored
    // TRANSMITTANCE sheet (`snapshot()` / exportCanvas('transparent'), white =
    // no pigment — the alpha-blind ink gate measures it) plus the engine's
    // COVERAGE field, exported eagerly in this same turn. The engine's own dab
    // law attenuates the settled paint under a dab by (1 - a) and adds the
    // carried pigment, so the committed base survives under the session's
    // stroke by exactly (1 - cover). The merge composites
    // t' = t_sheet x t_base^(1 - cover): the blended first render the artist
    // gets from a re-render, never the dark film-multiply. Both exports are
    // eager: the live layer clears the sheet on frame leave.
    // A cleared sheet still exports an opaque, near-uniform white texture tens
    // of KB large. Never let such a capture take ownership of the frame's cache.
    // quick-261109-uj0: the shared predicate decides on the global luminance
    // floor OR the color-aware pigment deficit against the sheet's own paper
    // baseline (yellow/orange are luminance-bright and would otherwise read as
    // blank). The densest capped window remains diagnostic only (localized
    // acceptance wiped fresh paint in the packaged build UAT).
    // 2026-11-21: the per-dab replacement weight the merge needs. Read in the
    // SAME turn as the sheet snapshot (the sheet session is cleared on frame
    // leave); null only when the engine has gone away, and the merge then
    // fails open to the raw sheet.
    const coverageCanvas = aquarelleEnginePortRef.current?.exportCanvas('coverage') ?? null;
    const ink = measureAquarelleCanvasInk(liveAlphaCanvas);
    const passesInkGate = passesAquarelleCaptureInkGate(ink);
    recordAquarelleRenderSplitEvent('studio-capture-entry', {
      playFrame,
      operationId: launch.operationId,
      launchStartFrame: launch.startFrame,
      stage: passesInkGate ? 'accepted' : 'ink-gate',
      ink: roundAquarelleInk(ink.globalInk),
      minInk: AQUARELLE_MIN_CAPTURE_INK,
      pigmentInk: roundAquarelleInk(ink.pigmentInk),
      pigmentPixels: ink.pigmentPixels,
      minPigmentInk: AQUARELLE_MIN_CAPTURE_PIGMENT_INK,
      localInk: roundAquarelleInk(ink.localInk),
      minLocalInk: AQUARELLE_MIN_CAPTURE_LOCAL_INK,
      inkPixels: ink.inkPixels,
      passesInkGate,
    });
    if (!passesAquarelleCaptureInkGate(ink)) {
      // quick-261109-uj0: production-visible ON PURPOSE. The DEV-gated event
      // above writes nothing in a packaged build, and the packaged beta2
      // rejection left no trace at all — this line is the evidence the next
      // reproduction needs. Exactly one line per rejection; no file, no async
      // work, no per-pixel loop.
      console.warn(`[aquarelle-capture] ink-gate rejected blank sheet frame=${playFrame} startFrame=${launch.startFrame} op=${launch.operationId} layer=${launch.layerId} track=${captureTrackId ?? 'active'} globalInk=${roundAquarelleInk(ink.globalInk)} pigmentInk=${roundAquarelleInk(ink.pigmentInk)} pigmentPixels=${ink.pigmentPixels} localInk=${roundAquarelleInk(ink.localInk)} inkPixels=${ink.inkPixels} minInk=${AQUARELLE_MIN_CAPTURE_INK} minPigmentInk=${AQUARELLE_MIN_CAPTURE_PIGMENT_INK} minLocalInk=${AQUARELLE_MIN_CAPTURE_LOCAL_INK}`);
      return;
    }
    const operationId = launch.operationId;
    const seq = ++aquarelleCaptureSeqRef.current;
    aquarelleLatestCaptureSeqByFrameRef.current.set(playFrame, seq);
    // 261019-mj2 Task 3: when this sheet's first stroke self-promoted a blank
    // key, the accepted key does not exist at stroke-end time. Writing pixels
    // now loses the capture gate; await the promotion, then persist onto the
    // created key with the BLANK frame as the multiply base (the generated
    // cell's pre-promotion cache must not bleed into the new key).
    const pendingFirstPaintTarget = (() => {
      const pending = pendingFirstPaintTargetRef.current;
      if (pending === null) return null;
      if (pending.source !== 'auto-key-paint') return null;
      if (pending.launchOperationId !== operationId) return null;
      if (pending.appFrame !== playFrame) return null;
      return pending;
    })();
    const runCapture = async () => {
      // 261027 UAT round 6: an explicit capture track (the OUTGOING track on a
      // switch flush) wins. The live active track has already moved to the
      // incoming track by then, so resolving it here was the cross-track
      // overwrite: the outgoing sheet landed on the incoming key.
      // 261027 UAT round 8: the default is the SESSION track — the sheet the
      // snapshot came from. The document id can diverge (a switch the session
      // never followed); using it is how a track's sheet landed on the other
      // track's key.
      const sessionTrackId = aquarelleSessionTrackIdRef.current;
      const documentTrackId = studioActiveTrackId();
      const explicitTrackId = typeof captureTrackId === 'string' && captureTrackId.length > 0
        ? captureTrackId
        : null;
      const targetTrackId = explicitTrackId ?? sessionTrackId ?? documentTrackId;
      if (explicitTrackId === null && sessionTrackId !== null && sessionTrackId !== documentTrackId) {
        recordAquarelleRenderSplitEvent('session-track-mismatch', {
          stage: 'capture',
          documentTrackId,
          sessionTrackId,
          playFrame,
        });
      }
      // 261028-k03c D7/T-k03c-04: a settle capture for the EXACT (track, frame)
      // a lift transaction owns must not race the punch — it read the PRE-erase
      // merge base and would land old bytes after the erase. Only that pair is
      // fenced: later captures and other frames/tracks always run.
      const liftTarget = aquarelleLiftEraseTargetRef.current;
      if (
        aquarelleLiftEraseInFlightRef.current
        && liftTarget !== null
        && liftTarget.frame === playFrame
        && liftTarget.trackId === targetTrackId
      ) {
        recordAquarelleRenderSplitEvent('studio-capture-entry', {
          playFrame,
          operationId,
          stage: 'lift-in-flight',
          targetTrackId,
        });
        return;
      }
      let cachedBase: RenderedFramePayload | null;
      let mergeBaseWasFresh = false;
      if (pendingFirstPaintTarget !== null) {
        const promotion = await pendingFirstPaintTarget.promise;
        // Failure policy: the stroke was discarded — never persist it.
        if (!promotion.ok) {
          recordAquarelleRenderSplitEvent('capture-base', {
            playFrame,
            stage: 'promotion-failed',
            pendingFirstPaintTarget: true,
          });
          return;
        }
        // Opaque-sheet law: the live sheet SOURCE-OVERS whatever base it gets.
        // A cloned key starts from its blank frame (the sheet alone); a blank
        // base needs no special blend — source-over encodes the sheet alone.
        cachedBase = pendingFirstPaintTarget.baseKind === 'clone' ? pendingFirstPaintTarget.blankFrame : null;
        aquarelleMergeBaseRef.current = { appFrame: playFrame, trackId: targetTrackId, base: cachedBase };
      } else if (aquarelleSheetSeeded.value) {
        // LIVE-SEED (2026-11-21): the live sheet was seeded with the committed
        // script, so it ALREADY carries this frame's committed paint in its own
        // ink/cover channels. Merging the cached base under it again would
        // count the same paint twice (a translucent stroke darkening the layer
        // below); the exported sheet alone IS the stored result. Roto-owned
        // composites (the promotion branch above, Lift punches) keep their law.
        cachedBase = null;
        aquarelleMergeBaseRef.current = { appFrame: playFrame, trackId: targetTrackId, base: null };
      } else {
        // The pin is per (track, frame): two tracks share frame numbers, so a
        // frame-only pin merged the incoming sheet over the outgoing base.
        if (
          aquarelleMergeBaseRef.current?.appFrame !== playFrame
          || aquarelleMergeBaseRef.current?.trackId !== targetTrackId
        ) {
          mergeBaseWasFresh = true;
          // 261028-k03h: the display cache can still be a transparent
          // placeholder (128-byte WebP) right after a navigation or a settle
          // commit while the KEY payload holds the real paint. Pinning that
          // placeholder made every later merge — and every raster Lift punch —
          // start from an empty base, so the next capture replaced the frame
          // with the live sheet alone (UAT: the paint vanished, then a full
          // re-render). Prefer the committed payload whenever the display
          // cannot prove pixels.
          const displayBase = findCachedRotoDisplayFrameRef.current(playFrame);
          // UAT 2026-11-18: a reference-only frame (bytes UNDEFINED) is not a
          // base. This exact `.bytes.length` read threw TypeError and aborted
          // EVERY cache capture on such a frame — no cache, no paint.
          const displayUsable = hasUsableFrameBytes(displayBase, AQUARELLE_PLACEHOLDER_MAX_BYTES);
          const payloadCandidate = displayUsable ? null : aquarelleKeyPayloadRef.current(playFrame);
          const payloadBase = hasUsableFrameBytes(payloadCandidate) ? payloadCandidate : null;
          aquarelleMergeBaseRef.current = {
            appFrame: playFrame,
            trackId: targetTrackId,
            base: displayUsable
              ? displayBase
              : payloadBase === null
                ? null
                : {
                    frameIndex: 0,
                    appFrame: playFrame,
                    bytes: payloadBase.bytes,
                    width: payloadBase.width,
                    height: payloadBase.height,
                  },
          };
        }
        cachedBase = aquarelleMergeBaseRef.current?.base ?? null;
        // The sheet ACCUMULATES strokes until the session ends, so the base
        // must stay the frame cache as of SHEET START (the session's one
        // overpaint target). Advancing it to the just-committed payload would
        // make each re-capture (settle → frame-leave → close) replace a
        // different target and drift from the session's opaque-sheet law.
      }
      const currentLaunch = launchContextRef.current;
      if (!currentLaunch || currentLaunch.operationId !== operationId) return;
      const targetDocument = physicPaintStore.getRotoPhysicalDocument(currentLaunch.layerId, targetTrackId);
      const targetClassification = targetDocument
        ? classifyPhysicPaintRotoGroupFrameTarget({ document: targetDocument, appFrame: playFrame })
        : null;
      const identityKey = targetDocument ? resolveRotoLivePixelIdentityKey(targetDocument, playFrame) : null;
      // 2026-12-18 UAT: the commit is ALWAYS the engine's dab law
      // (`coverage-composite`, t' = t_sheet x t_base^(1 - cover)) — exactly
      // the Studio live underlay view. A photo-placement frame needs no
      // special blend: its committed base already carries the photo (the bake
      // stamps it under the sheet), so the new dab replaces it by coverage
      // and the photo survives only where the dab does not reach. The earlier
      // 'photo-under-sheet' commit (pigment-alpha over the stamp/base) fused
      // the photo into every stroke at release ("premultiplied on photo").
      captureAquarelleRenderSplitDisplay('capture-base', playFrame, {
        sessionBase: {
          fresh: mergeBaseWasFresh,
          pinnedAppFrame: aquarelleMergeBaseRef.current?.appFrame ?? null,
        },
        pendingFirstPaintTarget: pendingFirstPaintTarget !== null,
        classification: summarizePhysicPaintRotoGroupFrameTarget(targetClassification),
        identityKey,
        mergeBlend: 'coverage-composite',
      }, cachedBase);
      // The snapshot is an eager canvas copy, so a retry can reuse it after the
      // live sheet was cleared by the frame change.
      const enqueue = (attempt = 1) => {
        const work = rotoPersistenceRef.current.captureLivePixels({
          layerId: launch.layerId,
          trackId: targetTrackId,
          appFrame: playFrame,
          // The ONE stored format: the opaque MODE.transparent transmittance
          // sheet. Save path, clipboard, ink gate and merge all read it.
          liveAlphaCanvas,
          cachedBase,
          // 2026-11-21 (the artist's live-vs-committed report): the engine's
          // OWN dab law. A dab attenuates the settled paint under it by
          // (1 - a) and adds the carried pigment, so the committed base
          // survives under the session's stroke by exactly (1 - cover):
          // t' = t_sheet x t_base^(1 - cover). Replaying the whole script
          // (the re-render the artist approves) applies the same law; the old
          // pigment-alpha lerp replaced the base wholesale (opaque yellow) and
          // a full transmittance product read dark.
          mergeBlend: 'coverage-composite',
          coverageCanvas,
          size: { width: canvasWidth, height: canvasHeight },
        });
        recordAquarelleRenderSplitEvent('capture-enqueue', {
          playFrame,
          attempt,
          basePresent: cachedBase !== null,
          identityKey,
          classification: summarizePhysicPaintRotoGroupFrameTarget(targetClassification),
        });
        void work.then((ok) => {
          recordAquarelleRenderSplitEvent('capture-work-result', { playFrame, attempt, ok });
        }).catch((error) => {
          recordAquarelleRenderSplitEvent('capture-work-result', {
            playFrame,
            attempt,
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        });
        return work;
      };
      const work = enqueue();
      // 261019-mj2 cache-loss: the frame-leave flush runs BEFORE the promotion
      // promise resolves, so a promotion-deferred capture enqueues after that
      // flush returned and would sit out CAPTURE_PRODUCE_QUIET_MS (6 s).
      // Force the transaction gate open right after each deferred enqueue;
      // non-deferred captures already ride the navigation flush.
      const flushDeferredPromotionCapture = () => {
        if (pendingFirstPaintTarget === null) return;
        void rotoPersistenceRef.current.flushLivePixels(playFrame).catch((error) => {
          console.error('[PhysicsPaintStudio] Aquarelle deferred capture flush failed', error);
        });
      };
      flushDeferredPromotionCapture();
      await work.then((ok) => {
        // Never advance the merge base here: the live sheet still contains the
        // committed paint, and the next capture would multiply it over itself.
        if (ok) return;
        // aquarelle-cache-lost-on-return: the stroke's own recorded physical
        // edit can advance the content revision between enqueue and commit, so
        // the capture gate treats the sheet as stale. The snapshot still holds
        // the frame's paint — retry once against the current revision, unless a
        // newer capture for this frame already owns its cache.
        if (aquarelleLatestCaptureSeqByFrameRef.current.get(playFrame) !== seq) return;
        const retryLaunch = launchContextRef.current;
        if (!retryLaunch || retryLaunch.operationId !== operationId) return;
        const retriedWork = enqueue(2);
        flushDeferredPromotionCapture();
        void retriedWork.catch((error) => {
          console.error('[PhysicsPaintStudio] Aquarelle cache retry failed', error);
        });
      }).catch((error) => {
        console.error('[PhysicsPaintStudio] Aquarelle cache write failed', error);
      });
    };
    const run = runCapture().catch((error) => {
      console.error('[PhysicsPaintStudio] Aquarelle cache capture failed', error);
    });
    aquarelleCapturesInFlightRef.current.add(run);
    notifyCaptureInFlightChanged();
    void run.finally(() => { aquarelleCapturesInFlightRef.current.delete(run); notifyCaptureInFlightChanged(); });
  }, [canvasWidth, canvasHeight]);
  // The replay route (declared far above) snapshots through this ref.
  aquarelleCaptureFrameRef.current = handleAquarelleCaptureFrame;

  // Save/close flush: force the sheet capture NOW (the snapshot is eager, so a
  // later engine.clear() cannot blank it), wait for captures suspended on an
  // auto-key promotion to enqueue, then drain the live-pixel transactions. The
  // engine-1 flush alone drained an empty queue while the sheet was still wet.
  //
  // v2.2.0 vector-rebake-flush-race: a vector path edit re-bakes through
  // runAquarelleScriptRebake, and the apply's ONLY pixel write is the publish
  // that ENDS applyAquarelleTimeline (headless bake, then upsertCachedFrame).
  // Capturing before that publish lands stores the PRE-edit image under the
  // POST-edit script, and the close then destroys the realm mid-apply — the
  // key reopens with the moved stroke empty (KEY = CACHE). So the flush first
  // waits the shared script-edit latch on its reactive edge, bounded by the
  // same 2000 ms close budget; a timeout REFUSES through the capsule and
  // throws, so the step-abort law keeps the close open (Draft-refusal
  // precedent), save/export reports unavailable and the raster path fails.
  // Every surface reaches the capture through this ONE helper.
  const flushAquarellePixels = useCallback(async (appFrame?: number): Promise<void> => {
    const settled = await waitForAquarelleScriptEditSettled();
    if (!settled) {
      setApplyMessage(AQUARELLE_FLUSH_SETTLING_MESSAGE);
      setApplyStatus('error');
      setLastError(AQUARELLE_FLUSH_SETTLING_MESSAGE);
      throw new Error(AQUARELLE_FLUSH_SETTLING_MESSAGE);
    }
    try {
      aquarelleFlushCaptureRef.current?.();
    } catch {
      // A stale/unmounted sheet must never fail the save/close flush.
    }
    // Open the capture queue's flush gate BEFORE awaiting the capture runs:
    // `flushLivePixels` is what calls `beginFlush`, and without it the capture
    // submitted above waits out CAPTURE_PRODUCE_QUIET_MS (6 s). Awaiting the
    // runs first blocked that call — Paint/Raster/close stalled ~6-10 s before
    // their capture could commit (Paint's first click looked like a no-op).
    await rotoPersistenceRef.current.flushLivePixels(appFrame);
    const inFlight = [...aquarelleCapturesInFlightRef.current];
    if (inFlight.length > 0) await Promise.allSettled(inFlight);
  }, [setApplyMessage, setApplyStatus, setLastError]);

  // quick-261025-awl (D-04): convert the current key to raster-only. The strip
  // receives a stable callback (rasterKeyImplRef.current) exactly like the
  // canvas-ready/completed-mutation precedents; the implementation is
  // reassigned every render so it always sees the latest closures.
  //
  // ORDER IS THE SAFETY CONTRACT: capture the pixels, verify the retained
  // raster, clear the engine ledger and reload the retained raster, and only
  // THEN purge both script stores. Every failure before the purge leaves the
  // stores untouched. The handler never writes activeModule — after the purge
  // the owner is null, so applyFrameModuleState leaves the module as it was.
  //
  // quick-261101-f5v (D-05): ONE per-key core owns that ordering, shared with
  // the rail run. It never refreshes the module and never persists — the
  // caller settles the run through finishRasterPurge.
  const rasterInFlightRef = useRef(false);
  async function rasterOneKeyCore(
    frame: number,
    stillValid: () => boolean,
  ): Promise<RasterOneKeyOutcome> {
    const scriptCell = resolveStudioScriptCell(frame);
    const owner = resolveFrameScriptOwner(frame, scriptCell);
    // Scriptless keys are never targeted — and never flushed.
    if (owner === null) return 'skipped';
    try {
      await flushAquarellePixels(frame);
      // Re-check after the await: navigation (or a rail edit) may have moved
      // on while the pixel flush was draining.
      if (!stillValid()) return 'stale';
      if (!findCachedRotoDisplayFrameRef.current(frame)) return 'unavailable';
      // The preview base is a LIVE-FRAME surface: a rail that excludes the
      // live frame must leave previewBasePort untouched.
      if (frame === (launchContextRef.current?.startFrame ?? -1)) {
        previewBasePort.clearPreviewBaseImage(true);
        previewBasePort.resetBackground(true);
        previewBasePort.clear();
        if (!loadCachedRotoReferenceFrame(frame, previewBasePort)) return 'reload-failed';
      }
    } catch {
      return 'failed';
    }
    // Committed: both stores lose the key's script (Memory-tab per-key
    // semantics + snapshot cleanup), then the ownership signal republishes.
    // A zero removal means a race left nothing to purge — nothing changed, so
    // there is nothing to persist either.
    if (purgeAquarelleFrameScript(frame) === 0) return 'stale';
    // 261026 ordered with the raster: the rastered pixels ARE the key's full
    // content now, so a pinned pre-script base is stale — the next stroke must
    // re-pin the rastered display as the new durable base.
    if (scriptCell?.keyId) {
      aquarelleDurableBaseByKeyRef.current.delete(scriptCell.keyId);
      aquarelleRecoveredBaseKeyIdsRef.current.delete(scriptCell.keyId);
    }
    return 'rastered';
  }
  const rasterKeyImplRef = useRef<(frame: number) => Promise<void>>(async () => {});
  rasterKeyImplRef.current = async (frame) => {
    // One in-flight guard for BOTH scopes (D-09): a second request during a
    // run is ignored.
    if (rasterInFlightRef.current) return;
    if (isPhysicalMutationLocked()) return;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return;
    if (rotoCachedPlayback.isActive) return;
    if (!readyToApply) return;
    // The confirmation may sit open while the window moves on (frame change,
    // track switch): a stale frame must never purge a different key.
    if (frame !== (launchContextRef.current?.startFrame ?? -1)) return;
    const reportNothingChanged = (message: string) => {
      setLastError(message);
      setApplyMessage(message);
      setApplyStatus('error');
    };
    rasterInFlightRef.current = true;
    try {
      const outcome = await rasterOneKeyCore(
        frame,
        () => frame === (launchContextRef.current?.startFrame ?? -1),
      );
      if (outcome === 'rastered') {
        finishRasterPurge([frame]);
        return;
      }
      if (outcome === 'unavailable') {
        reportNothingChanged(
          "The key's painted pixels are not available — nothing changed.",
        );
      } else if (outcome === 'reload-failed') {
        reportNothingChanged(
          "The key's painted pixels could not be reloaded — nothing changed.",
        );
      } else if (outcome === 'failed') {
        reportNothingChanged('Rastering the key failed — nothing changed.');
      }
      // 'skipped' and 'stale' stay silent, exactly like the pre-change
      // scriptless return.
    } finally {
      rasterInFlightRef.current = false;
    }
  };
  const handleRasterKeyRequest = useCallback((frame: number) => {
    void rasterKeyImplRef.current(frame);
  }, []);

  // 66-01 (D-01, D-02, D-03, D-14): the reference Paint handler. The Photo
  // Reference dialog's Paint button (and Cmd/Ctrl+Enter) reach it through a
  // ref-mirrored callback, so the implementation is reassigned every render
  // and always reads the latest cell, reference track and canonical content
  // revision at call time. Every guard fails closed with nothing changed.
  // quick 261217-s2u (D-01, D-02, D-04): the handler APPENDS one photo
  // placement event to the timeline and re-renders the key from the script —
  // the bake composites the photo under the sheet through the unchanged
  // Phase-66 stamp law.
  const referencePaintInFlightRef = useRef(false);
  const referencePaintImplRef = useRef<() => Promise<void>>(async () => {});
  referencePaintImplRef.current = async () => {
    if (referencePaintInFlightRef.current) return;
    if (isPhysicalMutationLocked()) return;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return;
    if (rotoCachedPlayback.isActive) return;
    if (!readyToApply) return;
    if (isPlaying) return;
    let flushed = false;
    const reportFailure = (message: string) => {
      setLastError(message);
      setApplyMessage(message);
      setApplyStatus('error');
    };
    // IN-02: the Photo Reference dialog renders Paint only while a launch
    // context exists (its layerId comes from this ref), so the ref is non-null
    // for every dialog-triggered invocation.
    const launch = launchContextRef.current!;
    const layerId = launch.layerId;
    const frame = launch.startFrame ?? -1;
    if (frame < 0) return;
    const trackId = studioActiveTrackId();
    // 66-05 (CR-02, D-14): the document is the routing authority and the
    // aquarelle session pin lags a track switch by one effect — both must agree.
    const stillOnTrack = () => {
      if (studioActiveTrackId() !== trackId) return false;
      const sessionTrack = aquarelleSessionTrackIdRef.current;
      return sessionTrack === null || sessionTrack === trackId;
    };
    const liveCell = physicPaintStore.getRotoPhysicalProjection(layerId, trackId)?.cells[frame];
    if (!liveCell || liveCell.kind !== 'real' || !liveCell.keyId) {
      reportFailure('No current key to paint — nothing changed.');
      return;
    }
    const scriptCell = resolveStudioScriptCell(frame);
    const scripted = resolveFrameScriptOwner(frame, scriptCell) !== null;
    const referenceTrack = getEfxPaintDocument(layerId)?.photoReference ?? null;
    if (referenceTrack === null || !referenceTrack.visibleInStudio || referenceTrack.opacity <= 0) {
      reportFailure('The reference is not visible — nothing changed.');
      return;
    }
    const verdict = physicPaintStore.getReferenceSourceFrameVerdict(layerId, frame);
    const image = verdict === null ? null : physicPaintStore.getDecodedImage(verdict.bytes);
    if (verdict === null || image === null) {
      reportFailure('The reference image is not ready — nothing changed.');
      return;
    }
    try {
      referencePaintInFlightRef.current = true;
      flushed = true;
      await flushAquarellePixels(frame);
      if (!stillOnTrack()) {
        reportFailure('The current key changed — nothing changed.');
        return;
      }
      const postFlushScripted = resolveFrameScriptOwner(frame, resolveStudioScriptCell(frame)) !== null;
      if (postFlushScripted !== scripted) {
        reportFailure("The key's script changed — nothing changed.");
        return;
      }
      // 66-05 (CR-05, D-12): the key snapshot is read AFTER the flush so the
      // scripted branch composes from flushed pixels and the scriptless branch
      // includes pending live pixels.
      const renderSource = physicPaintStore.getRotoPhysicalRenderSource(layerId, trackId, frame);
      if (renderSource === null || renderSource.kind !== 'real') {
        reportFailure('No current key to paint — nothing changed.');
        return;
      }
      const keyId = renderSource.keyId;
      const canonicalContentRevision = physicPaintStore.getRotoPhysicalContentRevision(layerId, trackId);
      if (canonicalContentRevision === null) {
        reportFailure('The current key is no longer editable — nothing changed.');
        return;
      }
      const expectedContentRevision = canonicalContentRevision;
      // 66-05 (CR-01, CR-02, D-08, D-14): semantic re-validation across awaits —
      // no launch object identity comparison; the active track, real cell and
      // canonical content revision must still match.
      const stillValid = () => {
        const liveLaunch = launchContextRef.current;
        if (liveLaunch === null) return false;
        if (liveLaunch.layerId !== layerId || liveLaunch.operationId !== launch.operationId) return false;
        if ((liveLaunch.startFrame ?? -1) !== frame) return false;
        if (!stillOnTrack()) return false;
        const activeCell = physicPaintStore.getRotoPhysicalProjection(layerId, trackId)?.cells[frame];
        if (activeCell === undefined || activeCell.kind !== 'real' || activeCell.keyId !== keyId) return false;
        return physicPaintStore.getRotoPhysicalContentRevision(layerId, trackId) === expectedContentRevision;
      };
      if (!stillValid()) {
        reportFailure('The current key changed — nothing changed.');
        return;
      }
      // quick 261217-s2u (D-01, D-02, D-04, parity-cache rule 6): pin the
      // durable base BEFORE the append, then record the photo placement as a
      // timeline event and re-render the key from the script. No purge, no
      // direct stamp, no cache upsert.
      const baseOk = await ensureAquarelleDurableBaseRef.current(frame);
      if (!baseOk) {
        reportFailure('The key could not be prepared for painting — nothing changed.');
        return;
      }
      if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) {
        reportFailure('Painting is blocked — a script apply is still running.');
        return;
      }
      if (!stillValid()) {
        reportFailure('The current key changed — nothing changed.');
        return;
      }
      const photoEvent = recordAquarellePhotoPlacement({
        playFrame: frame,
        keyId,
        sourceRef: verdict.ref,
        transform: {
          x: referenceTrack.transform.x,
          y: referenceTrack.transform.y,
          scaleX: referenceTrack.transform.scaleX,
          scaleY: referenceTrack.transform.scaleY,
          rotation: referenceTrack.transform.rotation,
        },
        opacity: referenceTrack.opacity,
        blendMode: referenceTrack.blendMode,
        reliefDepth: referenceTrack.reliefDepth,
        // 67-UAT-2 colour grade — old documents predate the fields (neutral 0).
        hue: referenceTrack.hue ?? 0,
        saturation: referenceTrack.saturation ?? 0,
        contrast: referenceTrack.contrast ?? 0,
        exposure: referenceTrack.exposure ?? 0,
        projectWidth: projectCanvasWidth,
      });
      aquarelleResetSheetRef.current?.();
      const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(frame));
      if (!ok) {
        removeAquarellePhotoPlacement(photoEvent.photoId);
        const error = rotoScript.error.peek();
        const message = buildRotoScriptApplyRefusalMessage(error)
          ?? (error instanceof Error && error.message.length > 0 ? error.message : null)
          ?? 'Painting the key failed — nothing changed.';
        reportFailure(message);
        return;
      }
      applyFrameModuleState(frame);
      setLastError(null);
      setApplyMessage('');
      setApplyStatus('idle');
      publishOperationResult('Painted to key');
      setPhotoReferenceTransformLocked(layerId, true);
      setPhotoReferenceVisible(layerId, false);
      referenceDialogOpen.value = false;
    } catch (error) {
      const message = error instanceof Error && error.message.length > 0 ? error.message : null;
      if (message !== null) {
        reportFailure(message);
      } else if (flushed) {
        reportFailure('Painting was interrupted while saving the last strokes — check the key before retrying.');
      } else {
        reportFailure('Painting the key failed — nothing changed.');
      }
    } finally {
      referencePaintInFlightRef.current = false;
    }
  };

  // quick-261101-f5v (D-01/D-06): the rail-scoped Raster run. The strip gets a
  // stable callback; the implementation is reassigned every render so the rail
  // selection, the physical projection and every session guard are re-resolved
  // at CALL time — a confirm dialog left open across a selection change can
  // never purge a different rail. One bounded pass, sequential awaits, no
  // retry, and a stop on any session guard break.
  const rasterRailImplRef = useRef<(kind: RasterRailTarget['kind'], railId: string) => Promise<void>>(async () => {});
  rasterRailImplRef.current = async (kind, railId) => {
    if (rasterInFlightRef.current) return;
    if (isPhysicalMutationLocked()) return;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return;
    if (rotoCachedPlayback.isActive) return;
    if (!readyToApply) return;
    const launch = launchContextRef.current;
    if (launch === null) return;
    const trackId = studioActiveTrackId();
    // The clicked rail identity must still be the live selection. A key rail
    // re-checks the reconciled selection; a Loop Clip rail re-checks the loop
    // selection AND that the clip still exists on this track.
    let railKeyIds: readonly string[];
    if (kind === 'key-rail') {
      const selection = effectiveSelectedRotoKeyRail;
      if (selection === null || selection.firstKeyId !== railId) return;
      railKeyIds = selection.keyIds;
    } else {
      if (selectedLoopClipId.value !== railId) return;
      const clip = physicPaintStore
        .getRotoPhysicalLoopClips(launch.layerId, trackId)
        .find((loopClip) => loopClip.loopId === railId);
      if (!clip) return;
      railKeyIds = clip.sourceKeyIds;
    }
    const projection = physicPaintStore.getRotoPhysicalProjection(launch.layerId, trackId);
    if (!projection) return;
    const entries = [
      ...new Map(
        railKeyIds
          .map((keyId) => ({ keyId, frame: projection.framesByKeyId.get(keyId) }))
          .filter((entry): entry is { keyId: string; frame: number } => (
            typeof entry.frame === 'number' && Number.isFinite(entry.frame)
          ))
          .map((entry) => [entry.frame, entry] as const),
      ).values(),
    ]
      .sort((left, right) => left.frame - right.frame)
      .filter((entry) => hasAquarelleScriptForFrame(entry.frame));
    if (entries.length === 0) return;
    rasterInFlightRef.current = true;
    try {
      let rastered = 0;
      let stopped = false;
      const purgedFrames: number[] = [];
      for (const entry of entries) {
        if (isPhysicalMutationLocked()
          || rotoScript.applying.peek() || rotoScript.mutationLocked.peek()
          || rotoCachedPlayback.isActive
          || !readyToApply) {
          stopped = true;
          break;
        }
        const outcome = await rasterOneKeyCore(entry.frame, () => {
          const cell = resolveStudioScriptCell(entry.frame);
          return cell !== null && cell.kind === 'real' && cell.keyId === entry.keyId;
        });
        if (outcome === 'rastered') {
          rastered += 1;
          purgedFrames.push(entry.frame);
        }
      }
      if (purgedFrames.length > 0) finishRasterPurge(purgedFrames);
      const copy = formatRasterRailRunCopy({
        rastered,
        targeted: entries.length,
        skipped: entries.length - rastered,
        stopped,
      });
      setApplyMessage(copy.message);
      setApplyStatus(copy.isError ? 'error' : 'idle');
      if (copy.isError) setLastError(copy.message);
    } finally {
      rasterInFlightRef.current = false;
    }
  };
  const handleRasterRailRequest = useCallback((kind: RasterRailTarget['kind'], railId: string) => {
    void rasterRailImplRef.current(kind, railId);
  }, []);

  // CACHE MERGE BASE (aquarelle-cache-lost-on-return): a frame change clears
  // the sheet, so the next session's first capture must re-read the cache as
  // its multiply base. Keeping the previous session's base drops that paint.
  const handleAquarelleSheetSessionEnd = useCallback(() => {
    aquarelleMergeBaseRef.current = null;
    aquarelleSheetHasPaintRef.current = false;
  }, []);

  // NAV FLUSH (paint-cache-empty-frame-on-key): registration callback for the
  // aquarelle layer's synchronous flush-capture (see navigateToSyncedPhysicalFrame).
  const handleAquarelleFlushCaptureReady = useCallback((flushCapture: (() => void) | null) => {
    aquarelleFlushCaptureRef.current = flushCapture;
    if (flushCapture === null) return;
    // A fresh sheet (module enter / remount) starts a new merge session — the
    // next capture re-reads the cache as its base so a later session never
    // resurrects a stale one.
    aquarelleMergeBaseRef.current = null;
    aquarelleSheetHasPaintRef.current = false;
  }, []);

  // SAVE PATH (261026-nvq): the layer registers its composited-sheet factory
  // through the canvas-mount seam; Save Script reads it through the clipboard
  // port. Ref-assignment only — no state, no signal, no render.
  const handleAquarelleSnapshotReady = useCallback((snapshot: (() => HTMLCanvasElement | null) | null) => {
    aquarelleSnapshotRef.current = snapshot;
  }, []);

  // Quick 261019-mj2 Task 3: same-frame sheet reset registration for the
  // generated-cell self-promotion (the Studio calls it synchronously).
  // 64-15: the reset is ONE function again — its session bookkeeping and its
  // pixel wipe. The split registration and the stroke-generation getter were
  // cover-only (the deferred post-ack wipe), gone with the punch architecture.
  const handleAquarelleResetSheetReady = useCallback((resetSheet: () => void) => {
    aquarelleResetSheetRef.current = resetSheet;
    aquarelleMergeBaseRef.current = null;
    aquarelleSheetHasPaintRef.current = false;
  }, []);
  // 2026-11-23: the layer's sheet-adoption registrar (the bake → live handoff).
  const handleAquarelleAdoptSheetReady = useCallback(
    (adopt: ((frame: number, sheet: SheetSnapshot) => boolean) | null) => {
      aquarelleAdoptSheetRef.current = adopt;
    },
    [],
  );
  // 261123-pee (HOLD-WET): the Dry ledger seam. The layer reports the engine's
  // own `fix()` outcome — `opened` means a 'dry' step opened, NOT "the sheet
  // was wet" — so one engine step is exactly one entry (a blank sheet records
  // none). The recorder rides a render-body ref (the script-edit recorder
  // precedent) so the handler stays identity-stable for the mount memo.
  const aquarelleDryRecorderRef = useRef<(() => void) | null>(null);
  aquarelleDryRecorderRef.current = rotoMoveHistory.recordAquarelleDry;
  const handleAquarelleDryApplied = useCallback((opened: boolean) => {
    if (opened) aquarelleDryRecorderRef.current?.();
  }, []);

  // FRAME SCOPE: identity-stable getter so the canvas-mount memo never
  // invalidates on frame navigation (the persistent Efx child contract).
  const getAquarellePlayFrame = useCallback(
    () => launchContextRef.current?.startFrame ?? 0,
    [],
  );

  // LIVE-SEED (2026-11-21): the committed frame script, transformed EXACTLY
  // as `applyAquarelleTimeline` transforms it for the commit bake — EVERY
  // event at its recorded slot, vector strokes re-gridded to their draw-time
  // cadence, Dry events cloned in order. dup-hidden-marker-divergence: a
  // hidden stroke is NOT filtered out here (quick 261130-rvr's render-seam
  // filter is the re-timing bug). The seed feeds the sheet cache's script
  // identity (aquarelleSheetSignature / hasCacheableScript), so it must
  // describe the PERFORMANCE the bake paints: a hidden stroke still spends
  // its time slot, and hiding one event is not the same performance as
  // deleting it — the digest hashes the marker itself, so a filtered seed
  // would key a hidden-stroke sheet and a deleted-stroke sheet identically.
  // Identity-stable getter (the mount memo contract); the event list is read
  // at seed time, never carried.
  // 2026-11-22: by FRAME. The layer reads the frame it is LEAVING to stamp
  // the sheet cache, so the getter must not fall back to the launch frame.
  const getAquarelleSeedEvents = useCallback(
    (frame: number) =>
      getAquarelleEventsForFrame(frame).map((event) =>
        isAquarellePhotoEvent(event)
          ? { ...event, transform: { ...event.transform } }
          : isAquarelleDryEvent(event)
            ? { ...event }
            : withAquarelleReplayGrid(event),
      ),
    [],
  );

  // F3 (R2.3): Studio paper → the aquarelle engine's deposit-grain preset.
  // Identity-stable getter — paper changes must not invalidate the mount memo.
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const getAquarellePaperId = useCallback(
    () => settingsRef.current.background,
    [],
  );
  // 261027 UAT round 9: the Studio paper's grain strength is the engine's
  // deposit-grain strength (the bake already applies it). The live sheet and
  // its re-bake must run on the same tooth or Move/Apply loses wash density.
  const getAquarellePaperGrainStrength = useCallback(
    () => settingsRef.current.grainStrength,
    [],
  );
  // quick 261222-tgt: the per-document "Paper emboss" getter (0..5, default 1)
  // — the grainStrength mirror the canvas layer reads live to bind
  // Engine.setPaperEmboss.
  const getAquarellePaperEmboss = useCallback(
    () => settingsRef.current.paperEmboss,
    [],
  );
  // 261222-fhh UAT: the paper-fond alignment verdict — true iff the DOM fond
  // under the live sheet is THIS engine's own seeded paperSheet at texture
  // coefficient 1: a procedural paper shared with the engine paper setting,
  // known preset, normalized grainScale 1, defined document seed, and an
  // aspect-equal project vs working canvas (same continuous paper field). The
  // DOM fond draws at t=1 regardless of grainStrength, so strength is not a
  // condition. Identity-stable getter (read live by applyLiveConfig).
  const getAquarellePaperFondAligned = useCallback(() => {
    const lc = launchContextRef.current;
    const layerId = lc?.layerId;
    if (!layerId) return false;
    const instruction = physicPaintStore.getDocumentFondInstruction(layerId);
    const paperTexture = instruction?.paperTexture;
    if (!paperTexture || !isProceduralPaperTexture(paperTexture)) return false;
    if (!(paperTexture in STUDIO_PAPER_TO_PRESET)) return false;
    if (paperTexture !== settingsRef.current.background) return false;
    if (normalizeGrainScale(instruction.grainScale ?? 1) !== 1) return false;
    const seed = getEfxPaintDocument(layerId)?.paperSeed ?? derivePaperSeed(layerId);
    if (typeof seed !== 'number' || !Number.isFinite(seed)) return false;
    const projectWidth = lc?.width ?? DEFAULT_PHYSICS_PAINT_CANVAS_WIDTH;
    const projectHeight = lc?.height ?? DEFAULT_PHYSICS_PAINT_CANVAS_HEIGHT;
    const working = getPhysicsPaintWorkingSize(projectWidth, projectHeight);
    return projectWidth * working.height === projectHeight * working.width;
  }, []);
  // 261028-k03 D3/D2: every Lift refusal is decided by the SAME preflight the
  // stroke end uses, at POINTERDOWN. Identity-stable so the mount memo never
  // invalidates; the preflight uses peeks/refs only.
  const getAquarelleLiftBlocked = useCallback(
    () => {
      const plan = planAquarelleLiftErase(launchContextRef.current?.startFrame ?? 0);
      return plan.kind === 'refuse' ? plan.message : null;
    },
    [planAquarelleLiftErase],
  );
  const handleAquarelleLiftBlocked = useCallback((message: string) => {
    setApplyMessage(message);
    setApplyStatus('error');
    setLastError(message);
  }, []);
  // 62-02 (D-03 / D-10): the painted-curve entrance's two Studio seams. Both
  // are declared BEFORE the shared commit so the shipped 61-10 region slices
  // (commit / handler) keep their exact boundaries and publication pins.
  //
  // `readCurveEntry` is the dialog's render-body classification read: ONE
  // recorded stroke, never a fit (the fit is an ENTRY action, never a
  // selection or gate action) and never a signal subscription.
  const readCurveEntry = useCallback((ids: readonly number[]): CurveEntryState | null => {
    if (ids.length !== 1) return null;
    const stroke = getRecordedAquarelleStroke(ids[0]!);
    if (!stroke) return null;
    return resolvePaintedCurveEligibility(stroke);
  }, []);
  // `enterPaintedCurve` is the ONE painted entrance, and entering path edit on
  // an anchorless painted stroke is now a pure VIEW entry (quick 261211-gp1):
  // arm the durable base FIRST (a refused arm fails closed and publishes the
  // shipped fixed copy), re-read the record (WR-03), fit the stroke's OWN
  // recorded samples, store the pending conversion in the ONE session latch,
  // then open the shipped path-edit latch. Nothing is written, baked, dirtied
  // or recorded until the first real gesture reaches the shipped ONE writer —
  // the exact conversion a vertex drag performs.
  const enterPaintedCurve = useCallback(async (ids: readonly number[]): Promise<boolean> => {
    if (ids.length !== 1) return false;
    const stroke = getRecordedAquarelleStroke(ids[0]!);
    if (!stroke) return false;
    if (resolvePaintedCurveEligibility(stroke).kind !== 'painted') return false;
    const armed = await armDraftBase();
    if (!armed) {
      // The awaited arm already published this fixed line; restating it keeps
      // the entry's refusal on the shipped capsule even if that changes.
      // Fail closed: nothing fitted, nothing converted, no latch.
      setApplyMessage(DRAFT_ARM_REFUSAL_MESSAGE);
      setApplyStatus('error');
      return false;
    }
    // WR-03: re-read the record after the durable-base await. A concurrent
    // entry or another edit that already converted this stroke owns it now;
    // this entry ends silently, with no refusal copy.
    const liveStroke = getRecordedAquarelleStroke(ids[0]!);
    if (!liveStroke) return false;
    if (resolvePaintedCurveEligibility(liveStroke).kind !== 'painted') return false;
    const fitted = simplifyVectorPathAnchors(
      fitVectorPathAnchors(liveStroke.points),
      liveStroke.points,
    );
    if (fitted.length < 2) {
      setApplyMessage(PATH_EDIT_DEGENERATE_DISABLED_REASON);
      setApplyStatus('error');
      setLastError(PATH_EDIT_DEGENERATE_DISABLED_REASON);
      return false;
    }
    // quick 261211-gp1 (D-gp1-01): the fitted anchors wait in the ONE session
    // latch. The shipped writer runs only when the first real anchor gesture
    // reaches it, so opening the editor costs no write, no bake, no dirty mark
    // and no undo entry; closing untouched drops the latch with the session.
    vectorPathSession.setPendingPathEditAnchors({
      anchors: fitted,
      curveMode: DEFAULT_VECTOR_PATH_CURVE_MODE,
    });
    vectorPathSession.enterPathEdit(String(ids[0]!));
    return true;
  }, [armDraftBase, setApplyMessage, setApplyStatus, setLastError]);

  // 61-15 (G-1/G-2): the ONE writer AND the ONE bake for a user path edit.
  // Guard order and the post-await Draft read mirror `handleAquarelleMoveStrokes`
  // (261101-o2m WR-03): the base recovery can settle Draft OFF, so a stale
  // `true` would skip the re-render over fresh pixels. Guards are `.peek()`/
  // ref reads only — the handler must not subscribe the Studio body. The edit
  // is recorded before the bake, and a failed bake restores the pre-edit
  // snapshot so nothing half-written survives.
  const commitAquarelleVectorPathEdit = useCallback(async (mutationId: number, anchors: readonly AquarelleAnchor[]): Promise<number | null> => {
    if (isPhysicalMutationLocked()) return null;
    if (rotoScript.applying.peek() || rotoScript.mutationLocked.peek()) return null;
    if (isAquarelleScriptEditInFlight()) return null;
    const playFrame = launchContextRef.current?.startFrame ?? 0;
    await ensureAquarelleDurableBaseRef.current(playFrame);
    // WR-03: read Draft only AFTER the await; `.peek()` never subscribes.
    const draft = draftMode.peek();
    // 62-UAT: the FIRST write on an anchorless painted stroke is the
    // conversion, and it mints the vector-edit default (Spline) — the same
    // mode a drawn vector is recorded and edited in. A later anchor edit on an
    // already-vector stroke never re-asserts a mode; the Curve row owns that.
    const converting = (getRecordedAquarelleStroke(mutationId)?.anchors?.length ?? 0) === 0;
    const editId = beginAquarellePathEdit(
      mutationId,
      anchors,
      converting ? { curveMode: DEFAULT_VECTOR_PATH_CURVE_MODE } : undefined,
    );
    if (editId === null) return null;
    // quick 261211-gp1 (D-gp1-04): the first write IS the conversion — once it
    // resolves an edit id the pending entry latch has done its job. A refused
    // write (null id) keeps it so a retry gesture can still convert.
    vectorPathSession.setPendingPathEditAnchors(null);
    // Defer route: the script commit above IS the edit — the engine re-render
    // is deferred to the ONE Draft settle. No in-flight flag (the edit is
    // synchronous), no reset, no apply. 61-20 (G-8/VEC-07): record BEFORE the
    // dirty flag — the deferred re-render changes only when pixels appear,
    // never whether the gesture is undoable. This is the seam's SECOND and
    // last record site (the other is the re-bake onSuccess tail).
    if (draft) {
      rotoMoveHistory.recordAquarelleScriptEdit(editId);
      setDraftPixelsDirty(true);
      setLastError(null);
      clearOwnedScriptApplyRefusal();
      return editId;
    }
    // 261112-i6d: the canvas veil is this gesture's ONE indicator — it carries
    // the stroke counter the apply pill would show, and the pill stands down
    // while it is up. The `applying` status stays because it is the busy gate
    // every key action reads; it publishes no copy of its own.
    setApplyStatus('applying');
    // 62-04 (D-13): ONE token-keyed record brackets this bake. An undo that
    // lands mid-apply cancels the token, so the sequence publishes neither
    // terminal, and then replays THIS editId — the previous history entry is
    // never consumed because the cancelled run wrote no ledger entry.
    const applyToken = vectorPathSession.beginPathEditApply(editId, mutationId, playFrame);
    const run = runAquarelleScriptRebake({
      isInFlight: isAquarelleScriptEditInFlight,
      // The veil is bracketed by the rebake's OWN latch, never around the
      // call: a refused (already in flight) rebake opens and closes nothing,
      // so the canvas never flashes a blocker for work it did not start.
      beginInFlight: () => {
        setAquarelleScriptEditInFlight(true);
        vectorPathSession.setPathEditRebakeActive(true);
      },
      endInFlight: () => {
        setAquarelleScriptEditInFlight(false);
        vectorPathSession.setPathEditRebakeActive(false);
      },
      resetSheet: () => aquarelleResetSheetRef.current?.(),
      applyTimeline: () => rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame)),
      onSuccess: () => {
        // 61-20 (G-8/VEC-07): the apply has resolved true, so the sheet holds
        // this exact path. Record ONE `aquarelle-script` entry — the ledger
        // tail that makes the gesture undoable. Never on the failure route.
        rotoMoveHistory.recordAquarelleScriptEdit(editId);
        setLastError(null);
        clearOwnedScriptApplyRefusal();
        // 261112-i6d: the veil closes on the latch, not here — the status just
        // returns to rest. Never `success`: that state filters later messages.
        setApplyStatus('idle');
      },
      onFailure: () => {
        // Put the pre-edit script back exactly, BEFORE publishing.
        // 61-26 (WR-02): the restore is revision-authoritative, so any bump
        // since the edit began makes it fail closed and leaves the script
        // half-applied behind a "restored" capsule. Re-anchor the ATTEMPTED
        // side first — it is content-checked, so the normal failure (this
        // edit's own side still live) re-seats the revision and the restore
        // succeeds, while a foreign mutation still fails closed and the
        // honest could-not-roll-back copy below fires.
        reanchorAquarelleEditFromLiveContent(editId, 'undo');
        const restored = restoreAquarelleEditSnapshot(editId, 'undo') !== null;
        const error = rotoScript.error.peek();
        const message = buildRotoScriptApplyRefusalMessage(error)
          ?? error?.message
          ?? (restored
            ? 'Could not re-apply the watercolor script — the path edit was restored.'
            : 'Could not re-apply the watercolor script — the path edit could not be rolled back.');
        setLastError(message);
        setApplyMessage(message);
        setApplyStatus('error');
        scriptApplyRefusalOwnedRef.current = true;
      },
      // D-13: the synchronous predicate the sequence reads at the produce and
      // commit turns. The token is this bake's alone — a stale token reads
      // false and can never suppress a newer apply.
      isCancelled: () => vectorPathSession.isPathEditApplyCancelled(applyToken),
      onCancelled: () => {
        // D-13: a cancelled bake publishes NOTHING — no ledger entry, no error
        // copy, no message. The undo branch replays this exact editId; every
        // latch is already free, so the status simply returns to rest.
        setApplyStatus('idle');
      },
    });
    pathEditApplySettledRef.current = run;
    let ok = false;
    try {
      ok = await run;
    } finally {
      // Compare-then-write on both halves: a newer bake can never be cleared
      // by this settle, even if this promise resolves after another began.
      if (pathEditApplySettledRef.current === run) pathEditApplySettledRef.current = null;
      vectorPathSession.clearPathEditApply(applyToken);
    }
    return ok ? editId : null;
  }, [
    isPhysicalMutationLocked,
    rotoScript,
    // The hook returns a fresh wrapper each render; its recorder is the
    // stable useCallback — depend on it, never the wrapper object.
    rotoMoveHistory.recordAquarelleScriptEdit,
    setLastError,
    setApplyMessage,
    setApplyStatus,
    clearOwnedScriptApplyRefusal,
  ]);
  // 261111-wd6: the Color tab's anchor branch reaches this commit by ref
  // (the handler that uses it is declared earlier in the body).
  aquarellePathEditCommitRef.current = commitAquarelleVectorPathEdit;

  // 61-10 (VEC-02 / T-61-34): the ONE path-edit seam. The overlay hands the
  // full next anchor list; this handler is the only writer. A missing stroke or
  // a stroke the admission predicate refuses is refused WHOLE — nothing is
  // written and the existing status capsule publishes the fixed line. 62-02
  // (D-10): `admitsPathEditWrite` is a strict superset of the pre-62
  // readable-anchors test — it also admits an eligible anchorless painted
  // stroke, whose gesture is the conversion the one commit then performs. A
  // null edit id for an admitted path is an in-flight or unchanged gesture,
  // which must publish nothing.
  const handleAquarelleVectorPathEdit = useCallback(
    async (mutationId: number, anchors: readonly AquarelleAnchor[]): Promise<number | null> => {
      const stroke = getRecordedAquarelleStroke(mutationId);
      if (!stroke || !admitsPathEditWrite(stroke)) {
        setApplyMessage(VECTOR_PATH_REJECTION_MESSAGE);
        setApplyStatus('error');
        setLastError(VECTOR_PATH_REJECTION_MESSAGE);
        return null;
      }
      return commitAquarelleVectorPathEdit(mutationId, anchors);
    },
    [commitAquarelleVectorPathEdit],
  );

  // 261027-klx: the mount's prop surface is the watercolor surface alone —
  // `PhysicsPaintCanvasMount` renders `AquarelleCanvasLayer` (+ the cached base
  // layer) and nothing else. The engine-1 seams (onEngineReady, pen sampling,
  // completion/performance/input telemetry, beforeEngineDestroy, stroke
  // metadata, the brush script overlay) are gone; `onEnginePortReady` is the
  // Wave 3 D8 narrow port the frame-editing controller consumes.
  const canvasMount = canvasMountPropsMemo.resolve([canvasWidth, canvasHeight, paperTextureScale, setCanvasMounted, handleAquarelleEnginePortReady, launchContext?.layerId, efxPaintVersion.value, projectCanvasWidth, settings.color, handleAquarelleStrokeEnd, handleAquarelleStrokeWillStart, handleAquarelleStrokeSettled, handleAquarelleCaptureFrame, handleAquarelleSheetSessionEnd, handleAquarelleResetSheetReady, handleAquarelleAdoptSheetReady, handleAquarelleDryApplied, handleAquarelleSnapshotReady, handleAquarelleMoveStrokes, getAquarellePlayFrame, getAquarelleSeedEvents, getAquarellePaperId, getAquarellePaperGrainStrength, getAquarellePaperEmboss, getAquarellePaperFondAligned, getAquarelleLiftBlocked, handleAquarelleLiftBlocked, handleAquarelleLiftDab, handleAquarelleDeleteStrokes, handleAquarelleTransformStrokes, handleAquarelleVectorPathEdit, handleAquarelleDuplicateStrokes], () => {
    // 48-06 (N2/N3): the active track's opacity/blend (D-01) ride the engine
    // shell as CSS group opacity/mix-blend — the D-05 exclusion keeps the
    // active track out of the monitor's composite, so without this the Studio
    // never shows the edited track's display properties. efxPaintVersion in
    // the deps re-resolves the memo on setTrackOpacity/setTrackBlend.
    const mountLayerId = launchContext?.layerId;
    const mountDocument = mountLayerId ? getEfxPaintDocument(mountLayerId) : null;
    const mountActiveTrack = mountDocument?.tracks.find((track) => track.id === mountDocument.activeTrackId);
    return {
      width: canvasWidth,
      height: canvasHeight,
      paperTextureScale,
      onCanvasMounted: setCanvasMounted,
      trackOpacity: mountActiveTrack?.opacity ?? 1,
      trackBlendMode: mountActiveTrack?.blendMode ?? 'normal',
      color: settings.color,
      // quick 261228-jgk: the paint layer id + project canvas width for the
      // reference-first photo base (AquarelleCanvasLayer.syncPhotoBase).
      layerId: mountLayerId,
      projectWidth: projectCanvasWidth,
      // FRAME SCOPE: identity-stable getter — the sheet previews the live
      // edit frame without invalidating the mount memo on navigation.
      getAquarellePlayFrame,
      // LIVE-SEED: the committed script the live sheet is seeded from.
      getAquarelleSeedEvents,
      getAquarellePaperId,
      getAquarellePaperGrainStrength,
      // quick 261222-tgt: the paper-level emboss getter (Engine.setPaperEmboss).
      getAquarellePaperEmboss,
      // 261222-fhh UAT: the DOM-fond alignment getter (CSS multiply pre-comp).
      getAquarellePaperFondAligned,
      // 64-07 (MED-17): a getter, not a value — the live sheet reads the
      // document light every frame and the canvas-mount memo stays stable.
      getAquarelleLight: documentLight,
      // 64-21 (MED-02): the document sheet seed on the same getter terms.
      getAquarellePaperSeed: documentPaperSeed,
      // 261028-k03 D3: the pointerdown gate's two legs.
      getAquarelleLiftBlocked,
      onAquarelleLiftBlocked: handleAquarelleLiftBlocked,
      // 261028-k03b: the live erase preview source (exact engine dabs).
      onAquarelleLiftDab: handleAquarelleLiftDab,
      onAquarelleStrokeEnd: handleAquarelleStrokeEnd,
      onAquarelleStrokeWillStart: handleAquarelleStrokeWillStart,
      onAquarelleStrokeSettled: handleAquarelleStrokeSettled,
      onAquarelleCaptureFrame: handleAquarelleCaptureFrame,
      onAquarelleFlushCaptureReady: handleAquarelleFlushCaptureReady,
      onAquarelleSnapshotReady: handleAquarelleSnapshotReady,
      onAquarelleSheetSessionEnd: handleAquarelleSheetSessionEnd,
      onAquarelleResetSheetReady: handleAquarelleResetSheetReady,
      onAquarelleAdoptSheetReady: handleAquarelleAdoptSheetReady,
      onAquarelleDryApplied: handleAquarelleDryApplied,
      onAquarelleDeleteStrokes: handleAquarelleDeleteStrokes,
      onAquarelleMoveStrokes: handleAquarelleMoveStrokes,
      // 261130-qyg: the ONE Alt+drag duplicate capability. A per-resolve
      // closure over the stable useCallback — never a per-render identity.
      onAquarelleDuplicateStrokes: (mutationIds: readonly number[], dxPx: number, dyPx: number) =>
        handleAquarelleDuplicateStrokes(mutationIds, { dxPx, dyPx }),
      onAquarelleTransformStrokes: handleAquarelleTransformStrokes,
      onAquarelleVectorPathEdit: handleAquarelleVectorPathEdit,
      onEnginePortReady: handleAquarelleEnginePortReady,
    };
  });
  // 48-05 (D-09): the missing-source capsule publication handler — maps the
  // program monitor's compare-then-write summary to the existing red-warning
  // status-capsule surface (the statusMessage/statusIsError bundle), naming the
  // document track when resolvable and the id otherwise. A null summary restores
  // the idle capsule. 48-06 (UAT-E): the monitor only ever publishes GENUINE
  // dangling sources (non-empty missingRefs) — a track that merely has no
  // content at the frame (normal end of rail) never raises the capsule. The
  // monitor already dedupes steady/cleared state, so every call here is a
  // genuine state transition (idempotent setter law; never a render-body write).
  // Identity-stable per launch context — navigation re-runs the monitor's
  // publish effect against the new document, which is a no-op when the missing
  // state is unchanged.
  const handleProgramMonitorMissingChange = useCallback((summary: EfxPaintProgramMonitorMissingSummary | null) => {
    if (summary === null) {
      setApplyStatus('idle');
      setApplyMessage(null);
      return;
    }
    const layerId = launchContext?.layerId ?? null;
    const trackName = layerId
      ? getEfxPaintDocument(layerId)?.tracks.find((track) => track.id === summary.firstTrackId)?.name
      : undefined;
    setApplyStatus('error');
    setApplyMessage(`Missing source on ${summary.missingCount} track(s) — first: ${trackName ?? summary.firstTrackId}`);
  }, [launchContext, setApplyStatus, setApplyMessage]);
  // 50-04 (S3): the reference missing-source capsule publication handler — maps
  // the ghost layer's compare-then-write boolean to the existing red-warning
  // status-capsule surface (D-04, Phase 48 D-09 family). A missing reference
  // source (a track exists but the resolved source frame is null) raises the
  // fixed copy; a resolved source or no track restores the idle capsule. The
  // report is INDEPENDENT of the visibility preference — fail-closed reporting
  // fires even when the overlay toggle is off. The ghost layer already dedupes
  // steady/cleared state, so every call here is a genuine state transition
  // (idempotent setter law; never a render-body write).
  const handleReferenceMissingSourceChange = useCallback((missing: boolean) => {
    if (missing) {
      setApplyStatus('error');
      setApplyMessage('Missing reference source — use Replace source to re-link.');
    } else {
      setApplyStatus('idle');
      setApplyMessage(null);
    }
  }, [setApplyStatus, setApplyMessage]);
  // 59-13: the canvas gizmo payload for the selected animated rail. The memo
  // watches its PRIMITIVE signature (the payload object is rebuilt on every
  // computed re-evaluation; depending on its identity would defeat the memo).
  const railMotionGizmoForCanvas = rotoTimelineActions.railMotionGizmo.value;
  // 261108-kvw: the read-only authored Position route and its cursor marker.
  // The route's primitive signature is the memo key; the marker object is read
  // through the memo closure below (it changes per scrub).
  const railMotionPathForCanvas = rotoTimelineActions.railMotionPath.value;
  const railMotionPathCursorForCanvas = rotoTimelineActions.railMotionPathCursor.value;
  const canvasStack = canvasStackPropsMemo.resolve([cachedRotoReferenceUrl, rotoCachedPlayback.playbackTick, rotoCachedPlayback.isActive, cachedRotoPlaybackComposition, rotoInputDisabled, rotoInputDisabledMessage, beginRotoFrameEdit, blockGeneratedFramePaintPointerDown, handleAquarelleColorPick, handleAquarelleAutoColorSample, handleAquarelleAutoColorMoveSample, handleAquarelleAutoColorStrokeEnd, handleAquarellePhotoTipsPress, onionOverlay, canvasKey, canvasMount, launchContext?.layerId, currentFrame, settings.background, settings.grainScale, settings.paperEmboss, isPlaying, efxPaintVersion.value, physicPaintVersion.value, canvasWidth, canvasHeight, projectCanvasWidth, paperTextureScale, activeModule.value, railMotionGizmoForCanvas?.signature ?? null, railMotionPathForCanvas?.path.signature ?? null], () => {
    // 48-05 (D-05): the program monitor config — concrete values only. The
    // monitor subscribes to the store version clocks in its OWN effect; this
    // memo re-resolves on document changes (efxPaintVersion.value) so a
    // row-click active-track switch re-targets the editing base promptly.
    // 49-04 (UAT fix): settings.background is a dep so the checkerboard verdict
    // re-resolves when the engine-side background mode changes.
    const programMonitorLayerId = launchContext?.layerId ?? null;
    const programMonitorActiveTrackId = programMonitorLayerId
      ? getEfxPaintDocument(programMonitorLayerId)?.activeTrackId ?? null
      : null;
    // 260922-rd4: lock state for the mutual-exclusion handle gates (read here
    // so efxPaintVersion — already a memo dep — re-resolves the mounts).
    const stackDocument = programMonitorLayerId
      ? getEfxPaintDocument(programMonitorLayerId)
      : undefined;
    // 48-06 (UAT-B): a hidden active track blanks the engine canvas by law
    // (261022-iff: Solo never hides its own target, so hide is the only
    // trigger), but the cleared engine surface can still carry the engine's own
    // background paint and would occlude the program monitor beneath — the
    // monitor owns the remaining visible tracks + the document
    // fond. The flag mirrors the cached-roto-playback treatment: the engine
    // canvases step aside (visibility: hidden) so the monitor owns the surface.
    const engineSurfaceHidden = programMonitorLayerId !== null
      && programMonitorActiveTrackId !== null
      && !resolvePhysicPaintTrackVisibility(programMonitorLayerId, programMonitorActiveTrackId);
    // 261027 (studio-strokes-lost-redraw RC-A): the watercolor SANDWICH. The
    // active track's aquarelle DOM stack (cached base z3 + live sheet z4)
    // paints ABOVE the single z-0 monitor INSIDE the tracks group, so the old
    // exclude-active single monitor could never reproduce the stack — every
    // track above the selected one was masked (the selection-dependent
    // composite loss). In Water color at rest the composite splits instead:
    // the main monitor draws the 'below' slice (tracks beneath + Background)
    // and a second monitor draws the 'above' slice (tracks above, background
    // suppressed) layered over the active DOM stack (z5, inside the group).
    // A hidden active track keeps the single-monitor path: the store's hide
    // filter already drops it and there is no DOM stack to sandwich.
    const useWatercolorSlices = activeModule.value === 'watercolor'
      && !isPlaying
      && !rotoCachedPlayback.isActive
      && !engineSurfaceHidden
      && programMonitorActiveTrackId !== null;
    // 49-03 (D-11 consumption half): the monitor fond is the DOCUMENT FALLBACK —
    // the same resolved instruction the flattened path uses (one authority, two
    // consumers, Pitfall 1). The per-track roto background metadata fond walk is
    // gone; the store resolves the fallback record to the fond instruction and
    // this memo bridges it to the fond-layer metadata. The monitor reads the
    // fond-LESS composite; this layer draws the paper beneath the isolated
    // tracks group so the active track's CSS blend never meets it.
    const fondInstruction = programMonitorLayerId
      ? physicPaintStore.getDocumentFondInstruction(programMonitorLayerId)
      : null;
    const fondBackground = fondInstruction ? fondInstructionToFondMetadata(fondInstruction) : null;
    // 261222-fhh UAT: the document paper seed for the fond sheet — pins the DOM
    // fond to the live engine's grain (field-identical paper under the multiply).
    const fondPaperSeed = documentPaperSeed() ?? null;
    // 49-03 (D-12): the transparency checkerboard shows ONLY when the effective
    // fond is fully transparent for the current frame — transparent fallback
    // (no fond instruction) AND the engine-side active background mode is
    // transparent (settings.background — the fond=fallback mapping is not fully
    // wired yet, so a paper/solid engine mode must suppress the checkerboard
    // even while the document fallback is still transparent) AND no clip
    // covering the frame (the gap verdict, consumed from the store's
    // already-resolved background-frame plumbing, not a re-resolution). With a
    // solid or paper fallback active the fond shows as today and the
    // checkerboard layer is absent.
    const showTransparencyCheckerboard = programMonitorLayerId !== null
      && fondInstruction === null
      && settings.background === 'transparent'
      && physicPaintStore.getBackgroundFrameVerdict(programMonitorLayerId, currentFrame) === 'gap';
    return {
      cachedRotoReferenceUrl,
      cachedRotoPlaybackTick: rotoCachedPlayback.playbackTick,
      cachedRotoPlaybackActive: rotoCachedPlayback.isActive,
      // 59-12 UAT fix: the ACTIVE track's rail transform at this frame. The
      // live engine shell bypasses the compositor, so the view mirrors this
      // transform on it — otherwise the edit view can never show rail motion.
      railMotionEditTransform: (() => {
        const layerId = launchContext?.layerId;
        if (!layerId) return null;
        // 59-12 UAT fix: playback frames are composited by the compositor
        // (cached playback raster / program monitor) — the live shell must not
        // apply the transform a second time, or the canvas reads off-center.
        if (isPlaying || rotoCachedPlayback.isActive) return null;
        const transform = physicPaintStore.getRotoPhysicalTrackMotionTransform(
          layerId,
          studioActiveTrackId(),
          currentFrame,
        );
        return transform !== null && !isEfxPaintTrackMotionIdentity(transform) ? transform : null;
      })(),
      cachedRotoPlaybackComposition,
      inputDisabled: rotoInputDisabled,
      inputDisabledMessage: rotoInputDisabledMessage,
      onInputIntent: beginRotoFrameEdit,
      blockPaintPointerDown: blockGeneratedFramePaintPointerDown,
      onColorPick: handleAquarelleColorPick,
      onAutoColorSample: handleAquarelleAutoColorSample,
      onAutoColorMoveSample: handleAquarelleAutoColorMoveSample,
      onAutoColorStrokeEnd: handleAquarelleAutoColorStrokeEnd,
      onPhotoTipsPress: handleAquarellePhotoTipsPress,
      onionOverlay,
      canvasKey,
      mount: canvasMount,
      engineSurfaceHidden,
      fondBackground,
      fondPaperSeed,
      showTransparencyCheckerboard,
      programMonitor: programMonitorLayerId ? {
        layerId: programMonitorLayerId,
        currentFrame,
        isPlaying,
        activeTrackId: programMonitorActiveTrackId,
        width: canvasWidth,
        height: canvasHeight,
        playbackTick: rotoCachedPlayback.playbackTick,
        onMissingSourcesChange: handleProgramMonitorMissingChange,
        // 261027-klx: Water color is the only module and the aquarelle canvas
        // IS the active track's live pixels — the engine-1 baked overlay it
        // used to stand in for is gone, so there is never a live overlay.
        liveOverlay: null,
        // 56-12: the live aquarelle canvas SUPPLIES the active track's pixels.
        // Including them here too double-composites (the "micro flash" when the
        // cache write lands) and over-saturates the live look. The watercolor
        // sandwich handles the at-rest composite with the below/above slices
        // (see useWatercolorSlices); a hidden active track is already dropped
        // by the store's hide filter, so exclusion is never needed.
        slice: useWatercolorSlices ? ('below' as const) : null,
        excludeActive: false,
      } : null,
      // 261027 (RC-A): the above-monitor — the sandwich's upper slice. The
      // public capsule seam stays on the main monitor (it reads the full
      // path); this instance only draws the tracks above the active track.
      programMonitorAbove: programMonitorLayerId && useWatercolorSlices ? {
        layerId: programMonitorLayerId,
        currentFrame,
        isPlaying: false,
        activeTrackId: programMonitorActiveTrackId,
        width: canvasWidth,
        height: canvasHeight,
        slice: 'above' as const,
      } : null,
      // 50-04 (S3): the reference ghost monitor-paint layer — concrete values
      // only. The ghost layer subscribes to the store version clocks in its OWN
      // effect; this memo re-resolves on document changes (efxPaintVersion.value)
      // so a source/opacity/transform/visibility change re-targets the draw. The
      // zoom is the project→working scale (paperTextureScale) so the reference
      // image (project resolution) fits the working canvas.
      referenceGhost: programMonitorLayerId ? {
        layerId: programMonitorLayerId,
        currentFrame,
        isPlaying,
        width: canvasWidth,
        height: canvasHeight,
        zoom: paperTextureScale,
        onMissingSourceChange: handleReferenceMissingSourceChange,
        blendMode: stackDocument?.photoReference?.blendMode ?? 'normal',
      } : null,
      // quick 261227-qi8: the hold-to-peek photo overlay — concrete values
      // only; the layer subscribes to the store clocks and aquarellePhotoPeekHeld
      // in its OWN effect (the peek signal is never read in the Studio root).
      photoPeek: programMonitorLayerId ? { currentFrame, isPlaying, width: canvasWidth, height: canvasHeight, layerId: programMonitorLayerId, projectWidth: projectCanvasWidth } : null,
      // 50-05 (Task 2, S4): the reference transform handles overlay — concrete
      // values only. The handles component subscribes to the store version
      // clocks in its OWN effect; this memo re-resolves on document changes
      // (efxPaintVersion.value) so a transform/lock change re-targets the
      // overlay. The zoom is the project→working scale (paperTextureScale) so
      // the handles overlay the ghost exactly (D-13). 260922-rd4 MUTUAL
      // EXCLUSION: both handle sets mount only while their own lock is open —
      // never two active sets at once (unlocking one locks the other at the
      // Studio unlock ports).
      referenceTransformHandles: programMonitorLayerId
        && stackDocument?.photoReference?.transformLocked === false
        ? {
          layerId: programMonitorLayerId,
          target: 'photo-reference' as const,
          currentFrame,
          isPlaying,
          width: canvasWidth,
          height: canvasHeight,
          zoom: paperTextureScale,
        } : null,
      // 260922-rd4: the BACKGROUND transform handles — the same envelope
      // (zoom = paperTextureScale) with target="background", gated on the
      // background's own lock.
      backgroundTransformHandles: programMonitorLayerId
        && stackDocument?.background.transformLocked === false
        ? {
          layerId: programMonitorLayerId,
          target: 'background' as const,
          currentFrame,
          isPlaying,
          width: canvasWidth,
          height: canvasHeight,
          zoom: paperTextureScale,
        } : null,
      // 59-13: the RAIL-MOTION gizmo — the same envelope and the same working
      // space (zoom = paperTextureScale), gated on a selected rail whose 59-06
      // view carries a non-null railId. The hook only emits a payload once the
      // command layer enables the gizmo, so this mount and the D-08 gate share
      // one verdict. The two legacy mounts above are unchanged.
      railMotionTransformHandles: railMotionGizmoForCanvas !== null
        ? {
          layerId: programMonitorLayerId,
          target: 'rail-motion' as const,
          currentFrame,
          isPlaying,
          width: canvasWidth,
          height: canvasHeight,
          zoom: paperTextureScale,
          railMotion: railMotionGizmoForCanvas,
          // 261108-kvw: the authored route rides the same envelope so the
          // handles render it inside their own SVG (behind the polygon).
          motionPath: railMotionPathForCanvas?.path ?? null,
          motionPathCursor: railMotionPathCursorForCanvas,
        } : null,
    };
  });
  // 43.6-08 (quick 260820-bjw): set-aware rotoKeyState overlay. With an active
  // rail set the strip's Copy/Duplicate/Paste buttons reflect SET scope —
  // Copy and Duplicate enable on the EFFECTIVE rail-set scope (a single rail is
  // a set of one, 43.6 Solo; Duplicate builds its payload fresh at click time and
  // is never clipboard-gated), Paste enables on the rail-set clipboard — so the
  // buttons/tooltips stop describing single-key scope. Without a set the overlay
  // is the exact session availability (byte-identical single-key path).
  const sessionKeyAvailability = rotoSession.actionAvailability.value;
  const effectiveRotoKeyState = hasEffectiveRailSetScope
    ? {
        actionAvailability: {
          ...sessionKeyAvailability,
          canCopy: rotoPhysicalActions.canCopyRailSet.value,
          canDuplicate: rotoPhysicalActions.canDuplicateRailSet.value,
          canPaste: rotoPhysicalActions.canPasteRailSet.value,
          pasteDisabledReason: rotoPhysicalActions.pasteRailSetDisabledReason.value
            ?? sessionKeyAvailability.pasteDisabledReason,
        },
        hasCopiedRotoKey: rotoSession.copiedKey.value !== null,
      }
    : { actionAvailability: sessionKeyAvailability, hasCopiedRotoKey: rotoSession.copiedKey.value !== null };
  // 47-01 mockup redesign: track CRUD + visibility intents (the add/duplicate
  // handlers moved up to the keyboard wiring — the pointer paths and the
  // guarded shortcuts share them). Each routes through its store op
  // fail-closed on the layer; refusals publish to the status capsule so the
  // user sees why the timeline did not change.
  const handleToggleTrackVisible = useCallback((trackId: string, visible: boolean) => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    const result = setTrackVisible(layerId, trackId, visible);
    if (!result.ok) setApplyMessage(result.error);
  }, [launchContext?.layerId]);
  const handleRenameTrack = useCallback((trackId: string, name: string) => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    const result = renameTrack(layerId, trackId, name);
    if (!result.ok) setApplyMessage(result.error);
  }, [launchContext?.layerId]);
  const handleDeleteTrack = useCallback((trackId: string) => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    const preview = requestDeleteTrack(layerId, trackId);
    if (!preview) { setApplyMessage('Could not delete track.'); return; }
    if (preview.isLastTrack) {
      setApplyMessage('A document must always have at least one Paint track.');
      return;
    }
    const result = commitDeleteTrack(layerId, trackId, true);
    if (!result.ok) setApplyMessage(result.error);
  }, [launchContext?.layerId, currentFrame]);
  // 47-02 Task 2: header-drag reorder routing — writes ONLY the order field,
  // never the stable UUID (Pitfall 1). 261022-iff: the per-track solo route is
  // retired; the ONE solo is the session focus in the playback pill.
  // 47 UAT + quick-260913-52r (D): the per-row frame-blending toggle flips the
  // track's canonical interpolation state THROUGH THE PHYSICAL COORDINATOR —
  // the only path that reaches the parent runtime (the apply/save authority)
  // and therefore the save. The old direct physicPaint-store write shipped
  // nowhere: the 52.1 push keys on efxPaintVersion (document structure), and
  // the doc-sync mirror refuses the reference-shaped wire document (canonical
  // revision mismatch). The interpolation op is active-track-scoped, so a
  // non-active row's toggle focuses that row first (one synchronous store
  // switch). Skipped while a physical edit is pending, like the toolbox
  // toggle.
  const handleToggleBlend = useCallback((trackId: string) => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    if (physicalEditCoordinator.pendingOperationId.value !== null) return;
    const document = getEfxPaintDocument(layerId);
    if (!document) return;
    const toggleBlend = () => {
      const trackDocument = physicPaintStore.getRotoPhysicalDocument(layerId, trackId);
      const current = physicPaintStore.getRotoPhysicalInterpolationState(layerId, trackId);
      const selectedKeyId = trackDocument?.selectedKeyId ?? null;
      void physicalEditCoordinator.executePhysicalEdit({
        operationKind: 'set-interpolation-enabled',
        expectedLaunch: { operationId: launchContext.operationId, layerId },
        records: physicPaintStore.getRotoRealKeyRecords(layerId, trackId),
        targetInterpolation: { enabled: !current.enabled, mode: current.mode },
        selectedKeyId,
        selectedAppFrame: selectedKeyId === null ? null : (trackDocument?.cursorAppFrame ?? null),
      });
    };
    // 261101-o2m (CR-01): a non-active row's toggle focuses that row first —
    // that switch is Draft-guarded like every other one, and a refused
    // recompute must not run the interpolation edit against an unswitched
    // track.
    if (document.activeTrackId !== trackId) {
      switchActiveTrack(layerId, trackId, toggleBlend);
      return;
    }
    toggleBlend();
  }, [launchContext, physicalEditCoordinator, switchActiveTrack]);
  const handleReorderTrack = useCallback((trackId: string, newOrder: number) => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    const result = reorderTrack(layerId, trackId, newOrder);
    if (!result.ok) setApplyMessage(result.error);
  }, [launchContext?.layerId]);
  // 47-01: the multi-track row bundle is document-derived. Reading
  // `efxPaintVersion.value` subscribes the bundle to every store mutation
  // (setActiveTrackId included) so a row-header click flips the active row.
  const multiTrackRowBundle = useMemo(() => {
    const layerId = launchContext?.layerId;
    if (!layerId) return {
      layerId: undefined, tracks: undefined, activeTrackId: undefined, background: undefined, photoReference: undefined,
      onSelectTrack: undefined, onAddTrack: undefined, onToggleTrackVisible: undefined,
      onToggleBlend: undefined, onRenameTrack: undefined,
      onDuplicateTrack: undefined, onDeleteTrack: undefined, onReorderTrack: undefined,
      onSelectTrackFrame: undefined, onSelectTrackRail: undefined, onSelectBackgroundClip: undefined, onSelectBackgroundFrame: undefined,
      selectedBackgroundClipId: null, backgroundPlacementFrame: null,
    };
    const document = getEfxPaintDocument(layerId);
    if (!document) return {
      layerId, tracks: undefined, activeTrackId: undefined, background: undefined, photoReference: undefined,
      onSelectTrack: undefined, onAddTrack: undefined, onToggleTrackVisible: undefined,
      onToggleBlend: undefined, onRenameTrack: undefined,
      onDuplicateTrack: undefined, onDeleteTrack: undefined, onReorderTrack: undefined,
      onSelectTrackFrame: undefined, onSelectTrackRail: undefined, onSelectBackgroundClip: undefined, onSelectBackgroundFrame: undefined,
      selectedBackgroundClipId: null, backgroundPlacementFrame: null,
    };
    return {
      layerId,
      tracks: document.tracks,
      activeTrackId: document.activeTrackId,
      background: document.background,
      photoReference: document.photoReference,
      // 49-06 (UAT round 2): selecting a Paint track returns the right panel to
      // Track option — it clears any selected Bg clip (the Background tab
      // disappears) and switches the tool tab to Track.
      onSelectTrack: (trackId: string) => {
        // 261101-o2m (CR-01): Draft-guarded switch (the sixth entry point).
        switchActiveTrack(layerId, trackId, () => {
          selectedBackgroundClipId.value = null;
          rightPanelToolTab.value = 'track';
        });
      },
      onSelectTrackFrame: handleSelectTrackFrame,
      onSelectTrackRail: handleSelectTrackRail,
      // 49-06 (UAT round 2): a Bg rail click opens the Background option tab
      // (a THIRD tab — it never replaces Track option). Same-clip re-click
      // toggles the selection off and returns to Track option.
      onSelectBackgroundClip: (clipId: string) => {
        const next = selectedBackgroundClipId.value === clipId ? null : clipId;
        selectedBackgroundClipId.value = next;
        rightPanelToolTab.value = next === null ? 'track' : 'background';
      },
      // 49-06 (UAT round 2): the placement gesture — clicking an empty Bg cell
      // selects the target frame (the Import control lands there) and clears
      // any selected clip so the Track section stays reachable.
      onSelectBackgroundFrame: (frame: number) => {
        backgroundPlacementFrame.value = frame;
        selectedBackgroundClipId.value = null;
        rightPanelToolTab.value = 'track';
      },
      selectedBackgroundClipId: selectedBackgroundClipId.value,
      backgroundPlacementFrame: backgroundPlacementFrame.value,
      onAddTrack: handleAddTrack,
      onToggleTrackVisible: handleToggleTrackVisible,
      onToggleBlend: handleToggleBlend,
      onRenameTrack: handleRenameTrack,
      onDuplicateTrack: handleDuplicateTrack,
      onDeleteTrack: handleDeleteTrack,
      onReorderTrack: handleReorderTrack,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchContext?.layerId, efxPaintVersion.value, selectedBackgroundClipId.value, backgroundPlacementFrame.value, switchActiveTrack]);
  // 47-01: the Studio window owns its own efxPaintStore instance — track CRUD
  // mutates the CHILD document only. Push it to the main window on every
  // document mutation so the main window's save path serializes the same
  // track list (idempotency is guarded by document revision on the main
  // side). The push fires for the launch registration too — both windows
  // already hold that document, so it is a revision no-op.
  // 47-01 UAT round 7: push the LIVE runtime projection (serializeRuntimeIntoDocument)
  // instead of the raw document — the raw document never re-projects the
  // child's runtime, so Track 1's rotoPhysical stayed at launch state and the
  // main window's runtime mirror + save path diverged from the child's live
  // records (delete rejections, keys lost on save).
  // 52.1 (Part 1): the push fires ONLY on document-structure changes
  // (efxPaintVersion). Physical edits (drag/paint) are excluded — they ship
  // their result via the applyPayload bridge, and the main window's save path
  // re-projects frames/rotoPhysical from its own runtime (updated by
  // applyPayload), so a document sync on every paint event was redundant (the
  // 52.1 slowdown: a full 10MB document re-serialized + base64-encoded twice
  // per action). The round-8 physicPaintVersion debounce is retired.
  // 52.1 (Fix A): the push's serialize bumps efxPaintVersion, which re-fires
  // the immediate push effect — the same document would cross the bridge twice
  // per gesture. The guard skips the duplicate; its hasPushed latch keeps the
  // launch/crash-recovery mount push alive.
  const documentSyncPushGuardRef = useRef<DocumentSyncPushGuard | null>(null);
  if (documentSyncPushGuardRef.current === null) {
    documentSyncPushGuardRef.current = createDocumentSyncPushGuard();
  }
  // quick-260921-ffh: the decision is the hoisted guard link (the guard read +
  // the duplicate check). It is created here, once per render, exactly where
  // the render used to read the ref into a local. It consults the REF at
  // decision time, so the retry armed by the failure path below (:3981) is
  // decided against the guard that path installed — not against the one every
  // earlier push latch made look like a duplicate.
  const documentSyncPushDecision = createDocumentSyncPushDecision(
    documentSyncPushGuardRef,
    () => efxPaintVersion.peek(),
  );
  // 260921-e21 (T-260921-e21-03): the guard latches its fingerprint BEFORE the
  // send resolves, so a failed send would suppress the same content for the
  // rest of the session unless the guard is re-armed. This counts the automatic
  // re-flushes already armed for the current failure streak; a landed push
  // resets it.
  const documentSyncPushFailuresRef = useRef(0);
  const pushLiveProjection = (layerId: string, mode: 'Tauri' | 'Browser fallback'): Promise<void> | null => {
    const pushStartedAtMs = performance.now();
    const document = documentSyncPushDecision.decide(() => {
      try {
        return serializeRuntimeIntoDocument(layerId);
      } catch {
        return getEfxPaintDocument(layerId);
      }
    });
    recordPhysicsPaintPerformance({
      stage: 'bridge.docSyncSerialize',
      category: 'sync-cpu',
      durationMs: performance.now() - pushStartedAtMs,
      timestamp: performance.now(),
    });
    if (!document) return null;
    // 49-06 (UAT round 11): carry the runtime background source bytes to the
    // main window — ITS registry is only hydrated at project load, so a clip
    // added during the child session (the Bg-picker import) resolves 'missing'
    // in the main composite without this transfer. Only the refs this
    // document's clips use, and only those with registered bytes.
    const backgroundSources: Record<string, string> = {};
    for (const clip of document.background.clips) {
      for (const ref of clip.sourceFrameRefs) {
        if (backgroundSources[ref]) continue;
        const bytes = physicPaintStore.getBackgroundSourceImageBytes(ref);
        if (bytes !== null) backgroundSources[ref] = encodeSourceBytesForDocumentSync(bytes);
      }
    }
    // Crash-recovery checkpoint: the compositor-death watchdog reloads the
    // child when the window goes black. sessionStorage survives the reload, so
    // the Studio rehydrates from THIS document instead of the stale launch
    // context — the session survives (bounded by the push debounce). The
    // checkpoint is bound to this launch's operationId (quick-260913-52r H):
    // a checkpoint left by an earlier Studio session is never substituted.
    const checkpointStartedAtMs = performance.now();
    const checkpointOperationId = launchContextRef.current?.operationId;
    if (checkpointOperationId) writeEfxPaintSessionDocumentCheckpoint(checkpointOperationId, document);
    recordPhysicsPaintPerformance({
      stage: 'bridge.docSyncCheckpoint',
      category: 'sync-cpu',
      durationMs: performance.now() - checkpointStartedAtMs,
      timestamp: performance.now(),
    });
    return sendEfxPaintDocumentSync(
      document,
      mode,
      Object.keys(backgroundSources).length > 0 ? backgroundSources : undefined,
    ).then(() => {
      // The document reached the main realm: the failure streak is over and the
      // retry budget re-arms. The pending flag is left as the caller set it —
      // clearing it here would swallow a mutation that landed DURING the send.
      documentSyncPushFailuresRef.current = 0;
    }).catch((error) => {
      // 260921-e21 (T-260921-e21-03): a failed send must not swallow the change
      // that was riding it. Re-arm the guard (its fingerprint is latched for
      // this exact content, so the next attempt would be skipped silently) and
      // keep the change owed for a bounded number of automatic re-flushes.
      documentSyncPushGuardRef.current = createDocumentSyncPushGuard();
      if (documentSyncPushFailuresRef.current < DOCUMENT_SYNC_MAX_AUTO_RETRIES) {
        documentSyncPushFailuresRef.current += 1;
        documentSyncDirty.value = true;
      }
      console.warn('[PhysicsPaintStudio] EFX Paint document sync failed:', error);
    }).finally(() => {
      recordPhysicsPaintPerformance({
        stage: 'bridge.docSyncTotal',
        category: 'async-elapsed',
        durationMs: performance.now() - pushStartedAtMs,
        timestamp: performance.now(),
      });
    });
  };
  // 52.1 (gesture-idle scheduler): STRUCTURAL mutations only SET a dirty flag;
  // the serialize + documentSync runs ONCE on the idle transition (gesture
  // path) or on a 2s debounce (non-gesture edits while already idle). Physical
  // edits are excluded (see Part 1 above) — they ship via applyPayload.
  const documentSyncDirtyRef = useRef(signal(false));
  const documentSyncDirty = documentSyncDirtyRef.current;
  motionDocumentSyncArmRef.current = () => { documentSyncDirty.value = true; };
  useEffect(() => {
    documentSyncDirty.value = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [efxPaintVersion.value]);
  // 52.1 (background sync on close): wire the close-flush refs to the live dirty
  // flag + push so a bare non-stroke document change survives window close.
  // 260921-e21 (T-260921-e21-04): a change stays OWED until a push was actually
  // attempted — the close gate reports a still-unpushed change (the retry
  // budget did not consume it), so the last flush of the session is never
  // skipped over a flag that a failed push left false.
  pendingDocumentSyncRef.current = () => documentSyncDirty.peek() || documentSyncPushFailuresRef.current > 0;
  flushDocumentSyncRef.current = async () => {
    if (!documentSyncDirty.peek() && documentSyncPushFailuresRef.current === 0) return;
    // quick 261230-gft follow-up 5: settle-time callers (publishDocumentSync)
    // can run before the re-render after setLaunchContext; Preact applies the
    // state updater synchronously in the setter, so the ref is fresh where the
    // render-state closure is not (follow-up 3 law).
    const layerId = launchContextRef.current?.layerId;
    const mode = bridgeModeRef.current;
    // 260921-e21: the pending change is consumed ONLY here, once the push mode
    // is confirmed and the send is about to be attempted. Clearing it while the
    // bridge mode is still unresolved (usePhysicsPaintBridgeMode starts
    // 'Unavailable') dropped it with no push and no retry — the reference
    // selection, the background keyframes and the (+) track all travel only
    // through this push, so one clear here lost the whole session's structure.
    if (layerId && (mode === 'Tauri' || mode === 'Browser fallback')) {
      documentSyncDirty.value = false;
      await pushLiveProjection(layerId, mode);
    }
  };
  motionDocumentSyncPublishRef.current = () => {
    documentSyncDirty.value = true;
    void flushDocumentSyncRef.current();
  };
  // Non-gesture path: a mutation while already idle flushes on a 2s debounce.
  // 52.1: also require 1s of real quiet at fire time — a 2s timer can still
  // land inside a short pause mid-train (idle flips after 400ms of silence).
  useEffect(() => {
    if (!documentSyncDirty.value) return;
    let timer: number | null = null;
    const tryFlush = () => {
      timer = null;
      if (!readInteractionIdle() || !documentSyncDirty.peek()) return;
      const quietMs = performance.now() - readLastInteractionAt();
      if (quietMs < DOCUMENT_SYNC_GESTURE_QUIET_MS) {
        timer = window.setTimeout(tryFlush, DOCUMENT_SYNC_GESTURE_QUIET_MS - quietMs);
        return;
      }
      const layerId = launchContext?.layerId;
      const mode = bridgeModeRef.current;
      // 260921-e21 (T-260921-e21-04): consumed only once the push mode is
      // confirmed — an unresolved mode must leave the change pending for the
      // next flush instead of clearing it into nothing.
      if (layerId && (mode === 'Tauri' || mode === 'Browser fallback')) {
        documentSyncDirty.value = false;
        void pushLiveProjection(layerId, mode);
      }
    };
    timer = window.setTimeout(tryFlush, 2000);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentSyncDirty.value, launchContext?.layerId]);
  // Gesture path: the idle transition flushes any pending dirty state once.
  // 52.1: the gesture flush must wait for 1s of REAL quiet, not the 400ms
  // idle flip — that flip lands in the gap between two strokes, and on a
  // virgin frame the full-document serialize + push + main-window cold decode
  // saturate the shared GPU process exactly there (the felt 2nd-stroke
  // glitch). Re-arm until the gesture train has been silent for a full second.
  useEffect(() => {
    if (!interactionIdle.value) return;
    if (!documentSyncDirty.peek()) return;
    let timer: number | null = null;
    const tryFlush = () => {
      timer = null;
      if (!readInteractionIdle() || !documentSyncDirty.peek()) return;
      const quietMs = performance.now() - readLastInteractionAt();
      if (quietMs < DOCUMENT_SYNC_GESTURE_QUIET_MS) {
        timer = window.setTimeout(tryFlush, DOCUMENT_SYNC_GESTURE_QUIET_MS - quietMs);
        return;
      }
      const layerId = launchContext?.layerId;
      const mode = bridgeModeRef.current;
      // 260921-e21 (T-260921-e21-04): same contract as the debounced path — the
      // idle transition must not consume a change no push can carry yet.
      if (layerId && (mode === 'Tauri' || mode === 'Browser fallback')) {
        documentSyncDirty.value = false;
        void pushLiveProjection(layerId, mode);
      }
    };
    tryFlush();
    return () => {
      if (timer !== null) window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactionIdle.value, launchContext?.layerId]);
  // 52.1 (flush-before-save/export): the main window requests a synchronous
  // drain of the Studio's queued post-gesture work before it serializes the
  // project. The flush settles the engine, drains the Roto capture queue, and
  // pushes the document ONLY when a structural change is pending
  // (documentSyncDirty) — physical edits already ship via applyPayload, so a
  // document push on every auto-save was redundant (the 52.1 slowdown: the
  // auto-save → flush → documentSync path re-serialized the full document on
  // every paint/drag).
  const flushStudioStateRef = useRef<() => Promise<void>>(() => Promise.resolve());
  flushStudioStateRef.current = async () => {
    // 52.1: mid-gesture the unbounded finalize drain synchronously rasters the
    // previous stroke (~1.3s at 1080p) inside the user's current stroke — the
    // 2nd-stroke freeze. Completed strokes already carry their pixels through
    // the capture queue (copied at stroke end), and the interactive finalizer
    // drains the queue cooperatively once the gesture ends, so skip the drain
    // whenever a gesture is in flight; idle flushes keep the full contract.
    //
    // 52.2-15 (D-16): the steps below are unchanged; they now run inside the
    // Studio's one flush pipeline, which first waits out the gesture's queued
    // captures (the drain cannot race a capture still producing) and hands the
    // same drain to a concurrent close instead of running a second sequence.
    await runStudioFlush([
      // 261101-o2m (D-04, save/export exit): save and export both reach this
      // through `requestPhysicPaintFlush`. The ONE Draft recompute runs FIRST —
      // a throwing step aborts the drain before the capture and the document
      // push, so the flush request reports `unavailable` and the main realm
      // cancels the save/export while the gate is still active. Never a capture
      // over the frozen sheet.
      async () => {
        if (await settleDraftScript()) return;
        throw new Error('Draft recompute refused — save/export cancelled.');
      },
      () => {
        if (!readInteractionIdle()) return;
        // 261027-klx: Water color is the only module — drain the queued stroke
        // finalizations through the app-owned mutation port (the engine-1
        // wet-layer finalize call left with the Efx child). The sheet itself
        // flushes in the next step.
        rotoMutationPort.flushPendingStrokeFinalizations?.();
      },
      // Save must also flush the watercolor sheet. Without this the flush
      // drained an empty queue while the sheet was still wet and the package
      // serializer wrote the blank key payload (proven live: project saved at
      // 12:02:33, capture committed at 12:02:43, saved key was 88 bytes).
      () => flushAquarellePixels(),
      async () => {
        if (!documentSyncDirty.peek()) return;
        const layerId = launchContext?.layerId;
        const mode = bridgeModeRef.current;
        if (layerId && (mode === 'Tauri' || mode === 'Browser fallback')) {
          await pushLiveProjection(layerId, mode);
        }
      },
    ]);
  };
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void installPhysicPaintFlushRequestListener(() => flushStudioStateRef.current()).then((unsub) => {
      unlisten = unsub;
    });
    return () => unlisten?.();
  }, []);
  // 261101-o2m (D-05, T-261101-o2m-06): mirror the Draft gate to the MAIN
  // realm. The published value follows the PIXELS, never the switch alone — a
  // Draft session whose script has not diverged yet still blocks the autosave,
  // and a dirty state can never be published as clean. The flip to clean
  // happens only after a successful settle, so the main gate can never release
  // early. The 5s heartbeat keeps the main realm's 20s staleness belt fresh; a
  // dead webview stops heartbeating and the belt clears the gate. A narrow
  // lifecycle effect (never the Studio render body — rule 5).
  useEffect(() => {
    let heartbeat: ReturnType<typeof setTimeout> | null = null;
    const stopHeartbeat = () => {
      if (heartbeat !== null) {
        clearInterval(heartbeat);
        heartbeat = null;
      }
    };
    const dispose = effect(() => {
      const active = draftMode.value || draftPixelsDirty.value;
      stopHeartbeat();
      void publishStudioDraftMode(active);
      if (!active) return;
      heartbeat = setInterval(() => {
        void publishStudioDraftMode(true);
      }, PHYSIC_PAINT_DRAFT_HEARTBEAT_MS);
    });
    return () => {
      dispose();
      stopHeartbeat();
    };
  }, []);
  // 49-04 (Task 2): the scoped full-area asset picker (S2). The Studio realm's
  // imageStore is empty (Pitfall 2), so the picker populates its grid from the
  // main webview via the image-library bridge pair and imports new images
  // through the native dialog (capability dialog:allow-open, Task 1). The
  // controller is signal-driven (no useState — efx-preact-reactivity).
  // 50-03 (S2): the reference picker reuses the SAME controller + view as the
  // Bg picker (D-01) — only the title and the Confirm handler differ. The four
  // bridge/imageStore ports are shared; each controller keeps its own
  // refreshLibrary closure so the self-referencing projectDir peek stays
  // instance-local.
  const sharedPickerPorts = {
    requestLibrary: () => requestImageLibrary(),
    // quick-260921-bjm: the import is performed by the MAIN realm — the realm
    // that owns the library record the manifest persists. This used to call the
    // child realm's own imageStore import HERE, in the Studio webview: a
    // different module instance from the main webview's, so the record never
    // reached `buildMceProject().images` and the next launch showed an empty
    // gallery. The dialog-selected directory is deliberately unused (the main
    // realm resolves its own); the controller's pre-flight guard still runs
    // first.
    importFiles: async (paths: string[], _projectDir: string) => {
      const result = await requestImageImport(paths);
      if (!result.ok) throw new Error(result.error ?? 'Image import failed');
    },
    openDialog: async () => {
      const selected = await openNativeImageDialog({
        multiple: true,
        filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'tiff', 'tif', 'heic', 'heif'] }],
      });
      if (!selected) return null;
      return Array.isArray(selected) ? selected : [selected];
    },
    sortImages: (images: readonly MceImageRef[]) => sortImagesByOriginalFilename(images, (image) => image.original_filename),
    // 67-UAT: the gallery Remove button — the MAIN realm drops the library
    // item (imported image or converted decal set); the refresh closures
    // below then re-sync the Studio realm's stores.
    removeLibraryItem: (kind: 'image' | 'decal', id: string) => requestImageLibraryRemove(kind, id),
  };
  const backgroundPicker = useBackgroundAssetPickerController({
    ...sharedPickerPorts,
    refreshLibrary: async () => {
      const result = await requestImageLibrary();
      const dir = backgroundPicker.projectDir.peek();
      // 67-UAT: re-sync the Studio realm's own copy from the main listing — a
      // removed image must not be resurrected by the stale studio snapshot the
      // merge below reads.
      if (result.ok && dir) imageStore.loadFromMceImages(result.images, dir);
      const studioImages = dir ? imageStore.toMceImages(dir) : [];
      return mergeImageLibraries(result.ok ? result.images : [], studioImages);
    },
  });
  const referencePicker = useBackgroundAssetPickerController({
    ...sharedPickerPorts,
    // 65-06 (D-01/D-14/D-16/D-17): the reference gallery also accepts pack
    // JSONs — the dialog offers json only here (background/audio filters stay
    // unchanged), .json paths route to importDecalPacks (kind 'decal'), the
    // rest to importFiles, and the converted Diffuse auto-selects.
    openDialog: async () => {
      const selected = await openNativeImageDialog({
        multiple: true,
        filters: [{ name: 'Images and decal packs', extensions: ['jpg', 'jpeg', 'png', 'tiff', 'tif', 'heic', 'heif', 'json'] }],
      });
      if (!selected) return null;
      return Array.isArray(selected) ? selected : [selected];
    },
    importDecalPacks: async (paths: string[], batchId?: number) => {
      try {
        const result = await requestImageImport(paths, 'decal', batchId);
        if (!result.ok) throw new Error(result.error ?? 'Decal import failed');
        if (result.error) throw new Error(result.error);
        const decalRefs = result.decalRefs ?? [];
        if (decalRefs.length === 0 && result.errors.length > 0) throw new Error(result.errors.join('\n'));
        if (decalRefs.length > 0) imageStore.loadFromLibraryDecalRefs(decalRefs);
        return { decalIds: decalRefs.map((ref) => ref.id) };
      } finally {
        // 65-15 (WR-11): release the batch registration even when the request
        // throws or returns a total failure; a non-ok finish is logged.
        if (batchId !== undefined) {
          const finished = await finishDecalConversionBatch(batchId);
          if (!finished.ok) console.error('Failed to finish decal conversion batch', finished.error);
        }
      }
    },
    // 65-14 (gap T03.4 / CR-06): register the batch of json paths in the Rust
    // cancel registry before the picker enters converting; a non-ok result
    // throws so the picker shows the error and never starts converting.
    // 65-15 (CR-08): resolves the numeric batch id for the picker run.
    beginDecalConversionBatch: async (paths: readonly string[]) => {
      const result = await registerDecalConversionBatch(paths);
      if (!result.ok) throw new Error(result.error);
      return result.data;
    },
    // 65-15 (WR-10): release a late-registered batch when the picker aborts
    // during the registration await; a non-ok finish is logged, never thrown.
    finishDecalConversionBatch: async (batchId: number) => {
      const result = await finishDecalConversionBatch(batchId);
      if (!result.ok) console.error('Failed to finish decal conversion batch', result.error);
    },
    refreshLibrary: async () => {
      const result = await requestImageLibrary();
      const dir = referencePicker.projectDir.peek();
      // 67-UAT: re-sync the Studio realm's copy — a removed image must not be
      // resurrected by the stale studio snapshot the merge below reads.
      if (result.ok && dir) imageStore.loadFromMceImages(result.images, dir);
      const studioImages = dir ? imageStore.toMceImages(dir) : [];
      return mergeImageLibraries(result.ok ? result.images : [], studioImages);
    },
    refreshDecalLibrary: async () => {
      const result = await requestImageLibrary();
      // 65-03 (D-15): a failed refresh keeps the controller's current refs and
      // never throws — stale tiles clear on the next successful listing/error.
      if (!result.ok) return referencePicker.decalRefs.peek();
      const decalRefs = result.decalRefs ?? [];
      // Phase 67 (PROJ-13): the Studio realm's relief deposit and Relief depth
      // gate read imageStore.decalSets — hydrate the full sets (maps incl. the
      // Height path), not just the refs.
      if (result.decalSets !== undefined) imageStore.loadFromMceDecalSets(result.decalSets);
      else imageStore.loadFromLibraryDecalRefs(decalRefs);
      return decalRefs;
    },
    // 65-03 (D-02/D-04/D-05): the reference picker alone receives the decal
    // conversion progress and cancel seam — the shared ports and the
    // background/audio controllers never see them.
    subscribeConversionProgress: subscribeDecalConversionProgress,
    cancelDecalImport: (paths: readonly string[], batchId?: number) =>
      Promise.all(paths.map((path) => batchId !== undefined ? cancelDecalConversionInBatch(path, batchId) : cancelDecalConversion(path))).then(() => undefined),
  }, 'reference');
  // 49-04 (Task 2): temporary dev hook for the native checkpoint (Task 3) —
  // the S1 Import control lands in 49-05 and becomes the real opener. Exposed
  // as window.__openBackgroundPicker() so the user can invoke the picker from
  // the Studio console during UAT.
  const backgroundPickerOpenHookRef = useRef<(() => Promise<void>) | null>(null);
  backgroundPickerOpenHookRef.current = () => backgroundPicker.openPicker();
  useEffect(() => {
    (window as unknown as { __openBackgroundPicker?: () => void }).__openBackgroundPicker = () => {
      void backgroundPickerOpenHookRef.current?.();
    };
    return () => {
      delete (window as unknown as { __openBackgroundPicker?: () => void }).__openBackgroundPicker;
    };
  }, []);
  // 49-05 (Task 1): Confirm creates the Background clip at the CURRENT playhead
  // frame — read at Confirm time from the live cursor position (launchContext
  // startFrame updates on every navigation), never cached at picker-open time
  // (BKG-02/D-03). The natural-sorted reference order is the clip's source-frame
  // cycle order (D-02); the repeat defaults to finite 1. A playhead strictly
  // inside an existing clip rejects through the capsule with the locked import
  // copy (BKG-03/D-04) and the picker STAYS open so the selection survives;
  // success closes the picker and the rail reflects the accepted state via the
  // existing reactive plumbing.
  const handleConfirmBackgroundPicker = (sortedIds: string[]) => {
    const layerId = launchContext?.layerId;
    if (!layerId || sortedIds.length === 0) return;
    // 49-06 (UAT round 7): Replace mode — the section's Replace button set the
    // target clip; the confirmed refs swap that clip's source instead of adding
    // a new clip. The clip keeps its id/startFrame/repeat; only the source
    // cycle changes.
    const replaceTarget = backgroundReplaceTargetClipId.value;
    const landingFrame = backgroundPlacementFrame.value ?? currentFrame;
    const result = replaceTarget
      ? setBackgroundClipSource(layerId, replaceTarget, sortedIds)
      : addBackgroundClip(layerId, {
          startFrame: landingFrame,
          sourceFrameRefs: sortedIds,
          repeat: { mode: 'finite', count: 1 },
        });
    if (!result.ok) {
      if (result.reason === 'start-collision') {
        setApplyStatus('error');
        setApplyMessage("Couldn't place the clip here. The playhead is inside an existing clip. Nothing changed.");
      }
      return;
    }
    // 49-06 (UAT): the compositor only renders a clip once its source bytes are
    // in the runtime registry (`_backgroundSourceImages` → knownSources) — the
    // reopened-path hydration (49-02 BKG-09) is the SOLE production writer of
    // that registry, and the freshly imported clip was never passed through it.
    // Run it on the accepted document so the rail's cover frames resolve
    // 'content' instead of 'missing' (the monitor paper fond symptom). For a
    // replace, this re-hydrates the NEW refs (the document now carries them).
    const accepted = getEfxPaintDocument(layerId);
    if (accepted) {
      // 49-06 (UAT round 3): resolve the confirmed refs from the picker's OWN
      // image list as a fallback — the launch-time library load can miss a
      // freshly imported image (it only reaches the Studio realm's imageStore
      // on the next launch), and the picker's merged list is authoritative for
      // exactly the ids being confirmed.
      const pickerImages = backgroundPicker.images.peek();
      const pickerDir = backgroundPicker.projectDir.peek();
      void hydrateBackgroundSourceImagesFromLibrary(
        accepted,
        pickerDir ? { images: pickerImages, projectDir: pickerDir } : undefined,
      ).then((result) => {
        // 49-06 (UAT round 4/5): surface the hydration outcome — a clip whose
        // source bytes never reached the runtime registry stays paper fond, and
        // the reason (asset miss vs decode failure) is the diagnostic the user
        // reports back. When the hydration SUCCEEDED but the composite is still
        // paper, probe the render path so the exact failure point is named.
        if (result.missing.length > 0) {
          const first = result.missing[0];
          setApplyStatus('error');
          setApplyMessage(
            first.reason === 'asset-not-found'
              ? `Background source not found in the library (${first.ref}). The clip can't render.`
              : `Background source failed to load (${first.ref}). The clip can't render.`,
          );
          return;
        }
        const record = physicPaintStore.getFlattenedFrame(layerId, landingFrame, false);
        if (!record) {
          setApplyStatus('error');
          setApplyMessage('Background source decoded, but the composite is still pending. If this persists, the image may be too large to decode.');
          return;
        }
        const bgMissing = record.missing.find((entry) => entry.trackId === accepted.background.id);
        if (bgMissing) {
          setApplyStatus('error');
          setApplyMessage(`Background still missing at frame ${landingFrame}: ${bgMissing.missingRefs.join(', ')}.`);
        }
      });
    }
    // The placement marker is consumed — a stale target would collide with the
    // just-created clip on the next import. The replace target is consumed too.
    backgroundPlacementFrame.value = null;
    backgroundReplaceTargetClipId.value = null;
    backgroundPicker.cancel();
  };
  // 49-06 (UAT round 7): cancelling the picker must also clear the replace
  // target — a stale target would swap the wrong clip on the next confirm.
  const handleCancelBackgroundPicker = () => {
    backgroundReplaceTargetClipId.value = null;
    backgroundPicker.cancel();
  };
  // quick 261218-vgz: after a reference source is chosen, wait for hydration
  // and the decoded bitmap, then auto-fit an oversized reference image into the
  // canvas (uniform contain-fit, once). Guarded by the accepted track id +
  // revision so a source change or manual edit in the meantime wins; each axis
  // keeps its existing scale sign while x, y and rotation are preserved.
  const fitReferenceImageIntoCanvas = (
    layerId: string,
    accepted: EfxPaintDocument,
    hydration: Promise<unknown>,
  ) => {
    const acceptedTrack = accepted.photoReference;
    if (!acceptedTrack) return;
    const acceptedId = acceptedTrack.id;
    const acceptedRevision = acceptedTrack.revision;
    void hydration
      .then(async () => {
        const verdict = physicPaintStore.getReferenceSourceFrameVerdict(layerId, currentFrame);
        if (!verdict) return;
        const bitmap = await physicPaintStore.whenDecodedImage(verdict.bytes);
        if (!bitmap) return;
        const latest = getEfxPaintDocument(layerId)?.photoReference;
        if (!latest || latest.id !== acceptedId || latest.revision !== acceptedRevision) return;
        const fit = computeReferenceAutoFitScale(
          bitmap.width,
          bitmap.height,
          projectCanvasWidth,
          projectCanvasHeight,
        );
        if (fit === null) return;
        setPhotoReferenceTransform(layerId, {
          ...latest.transform,
          scaleX: latest.transform.scaleX < 0 ? -fit : fit,
          scaleY: latest.transform.scaleY < 0 ? -fit : fit,
        });
      })
      .catch(() => {});
  };
  // 50-03 (S2): Confirm REPLACES the reference source in one undoable operation
  // (D-03). The confirmed ids are already natural-sorted by the picker's
  // buildConfirmedImageIds (D-02 — never asset UUID or click order); the store
  // call bumps the source revision (REF-04) and records one undo entry. The
  // reference source bytes hydrate through the library path so the ghost draw
  // (Plan 50-04) resolves them. Success announces the replacement capsule note.
  const handleConfirmReferencePicker = (sortedIds: string[]) => {
    const layerId = launchContext?.layerId;
    if (!layerId || sortedIds.length === 0) return;
    const result = setPhotoReferenceSource(layerId, sortedIds);
    if (!result.ok) {
      setApplyStatus('error');
      setApplyMessage(result.reason === 'invalid-source-refs'
        ? "Couldn't set the reference source. The selection is invalid."
        : "Couldn't set the reference source.");
      return;
    }
    // G-52-5: record the unified-ledger undo entry the 50-03 contract promises
    // (one undoable operation, D-03). Dropping the descriptor left an
    // unrecorded document replacement in the chain — every entry recorded
    // BEFORE a reference placement/replacement failed the live-authority guard
    // forever, killing undo/redo for the session.
    if (result.descriptor) rotoMoveHistory.recordBackgroundEdit(result.descriptor);
    // Warm the reference registry with the freshly confirmed refs (mirrors the
    // Bg picker's hydration — the reopened path is the sole production writer,
    // and a fresh import never passed through it).
    const accepted = getEfxPaintDocument(layerId);
    photoReferenceSectionPortsRef.current.setTransformLocked(layerId, false);
    photoReferenceSectionPortsRef.current.setVisible(layerId, true);
    if (accepted) {
      const pickerImages = referencePicker.images.peek();
      const pickerDir = referencePicker.projectDir.peek();
      const hydration = hydrateReferenceSourceImagesFromLibrary(
        accepted,
        pickerDir ? { images: pickerImages, projectDir: pickerDir, decalRefs: referencePicker.decalRefs.peek() } : undefined,
      );
      fitReferenceImageIntoCanvas(layerId, accepted, hydration);
    }
    publishOperationResult('Reference source replaced.');
    referencePicker.cancel();
  };
  // 50-03 (S2): Cancel returns to the Studio untouched — no source change, no
  // document mutation.
  const handleCancelReferencePicker = () => {
    referencePicker.cancel();
  };
  /* ---------------------------------------------------------------------------
   * 52.5-01b (D-02/D-03/D-05) + 261008-ig1 Task 2: the Document sound flow.
   * The signal declarations moved UP beside `rightPanelToolTab` (the keyboard
   * hook's state reads `selectedSoundId` — TDZ law). What lives HERE: the
   * controller instance — the gallery Confirm flow drives the SAME signal
   * instance the modal renders (beginReading → decode → applyImportedSource /
   * applyReplacedSource → endReading) — and the handlers below it.
   * ------------------------------------------------------------------------- */
  const refreshAudioAssets = async (): Promise<PhysicPaintAudioAssetRef[]> => {
    const result = await requestImageLibrary('audio');
    const assets = result.ok ? result.audioAssets ?? [] : [];
    audioProjectDir.value = result.ok && result.projectDir.length > 0 ? result.projectDir : null;
    return assets;
  };
  // 261009-ofk: disk-based missing probe — the file at sourcePath must resolve.
  const refreshMissingAudioPaths = async (): Promise<void> => {
    const layerId = launchContext?.layerId;
    if (!layerId) return;
    const audios = getEfxPaintDocument(layerId)?.audios ?? [];
    const sourcePaths = audios.map((clip) => clip.sourcePath);
    const missing = await collectMissingSoundSourcePaths(sourcePaths, async (p) => {
      try {
        const r = await fetch(assetUrl(p));
        void r.body?.cancel();
        return r.ok;
      } catch {
        return false;
      }
    });
    missingAudioSourcePaths.value = missing;
  };
  // 61-08 (D-05 / D-06): session-only tool state resets per Studio open — the
  // window is a fresh document per open, and a view remount inside one document
  // also gets a clean tool surface. No render-body write, no document deps.
  useEffect(() => {
    vectorPathSession.resetForStudioOpen();
  }, []);
  // 62-UAT: the canvas double-click adapter cannot reach this Studio's
  // durable-base arm, so the ONE painted entrance is registered here. The
  // cleanup detaches it on remount; an unregistered slot fails closed (the
  // double-click selects nothing and enters nothing).
  useEffect(() => {
    registerPaintedCurveEntrance(enterPaintedCurve);
    return () => registerPaintedCurveEntrance(null);
  }, [enterPaintedCurve]);
  useEffect(() => {
    void refreshAudioAssets();
    void refreshMissingAudioPaths();
    return undefined;
  }, []);
  const audioModalController = usePhysicsPaintAudioController({
    layerId: launchContext?.layerId ?? '',
    // 261008-ig1 Task 2: the controller resolves the edited clip from THIS
    // selection (never the list head) — same signal the band + modal bind.
    selectedSoundId,
    ports: {
      getDocument: (layerId) => getEfxPaintDocument(layerId) ?? undefined,
      // addSound/patchSound/removeSound default to the per-clip store doors
      // (no slot shim — 261008-ig1 Task 2).
      getFps: () => launchContext?.fps ?? efxPaintDocumentAudioStore.getFps(),
      isSoundMissing: (sound) => isSoundSourceMissing(missingAudioSourcePaths.value, sound.sourcePath),
      // 261010-ht0 F5: Fit to view reads the strip-registered viewport getter
      // (module-level, no per-scroll signal).
      getTimelineViewport: () => getTimelineViewportFrames(),
    },
  });
  // 261008-ryq: publish the LATEST controller to the identity-stable ports ref
  // (render-body ref write — launchContextRef precedent, not a signal).
  audioModalControllerRef.current = audioModalController;
  // 52.5-01b (D-02/D-03): the ONE shared gallery in kind 'audio' mode — same
  // controller, same region-swap view; only the listing target, the dialog
  // filter and the import kind differ (never a second picker, never a new
  // file-dialog path). Audio filter = the D-04 format list + the main app's
  // extra containers (m4a/aif/aiff decode through the same audioEngine path).
  const audioPicker = useBackgroundAssetPickerController(
    {
      requestLibrary: () => requestImageLibrary('audio'),
      importFiles: async (paths: string[], _projectDir: string) => {
        const result = await requestImageImport(paths, 'audio');
        if (!result.ok) throw new Error(result.error ?? 'Audio import failed');
      },
      openDialog: async () => {
        const selected = await openNativeImageDialog({
          multiple: true,
          filters: [{ name: 'Audio', extensions: ['wav', 'mp3', 'aac', 'flac', 'm4a', 'aif', 'aiff'] }],
        });
        if (!selected) return null;
        return Array.isArray(selected) ? selected : [selected];
      },
      sortImages: (images: readonly MceImageRef[]) => sortImagesByOriginalFilename(images, (image) => image.original_filename),
      // Audio mode never lists image rows (stub keeps the shared ports type).
      refreshLibrary: async () => [],
      // Post-import refresh doubles as the missing-probe set refresh.
      refreshAudioLibrary: refreshAudioAssets,
    },
    'audio',
  );
  // 52.5-01b: gallery Confirm — close FIRST (the step-aside lifts, so the
  // modal's `Reading audio…` / error states are visible during the decode),
  // then fetch + decode the confirmed ref through the EXISTING machinery
  // (assetUrl fetch → audioEngine.decode — D-04 no new decode path), cache
  // its peaks keyed by sourceId (the task-3 stain reads them), and commit
  // through the controller: 'append' = applyImportedSource (ALWAYS a fresh
  // clip, D-01), 'replace' = applyReplacedSource (the SELECTED clip's source,
  // position/in-out preserved). A successful commit reveals the edited clip.
  const handleConfirmAudioPicker = (sortedIds: string[]) => {
    const layerId = launchContext?.layerId;
    const assetId = sortedIds[0];
    const projectDir = audioPicker.projectDir.peek();
    if (!layerId || !assetId || !projectDir) return;
    const asset = audioPicker.audioAssets.peek().find((entry) => entry.id === assetId);
    if (!asset) return;
    audioPicker.cancel();
    void (async () => {
      audioModalController.beginReading();
      try {
        const response = await fetch(assetUrl(asset.sourcePath));
        if (!response.ok) throw new Error(`efxasset fetch failed (status ${response.status})`);
        const bytes = await response.arrayBuffer();
        const buffer = await audioEngine.decode(asset.id, bytes);
        // UAT round 4: the source frame count powers the band's trim window.
        audioPeaksCache.set(asset.id, computeWaveformPeaks(buffer), Math.max(1, Math.ceil(buffer.duration * (launchContext?.fps ?? efxPaintDocumentAudioStore.getFps()))));
        const source = {
          sourceId: asset.id,
          sourcePath: asset.sourcePath,
          durationSec: buffer.duration,
        };
        const mode = audioImportMode.peek();
        const result = mode === 'replace'
          ? audioModalController.applyReplacedSource(source)
          : audioModalController.applyImportedSource(source);
        audioModalController.endReading();
        if (result.ok) {
          audioModalController.clearError();
          // 261009-ofk: re-probe after a successful import/replace commit.
          void refreshMissingAudioPaths();
          // Reveal the edited clip on the strip (select + fresh nonce).
          const placedId = selectedSoundId.peek();
          const placed = placedId !== null
            ? getEfxPaintDocument(layerId)?.audios.find((clip) => clip.id === placedId)
            : undefined;
          if (placed) revealSoundClip(placed);
        }
      } catch {
        // E1/E10: decode failure surfaces the contracted error copy and
        // re-enables the CTA (busy cleared, prior clip/empty state retained).
        audioModalController.reportDecodeError();
      }
    })();
  };
  const audioModal = {
    open: audioModalTarget.value !== null,
    controller: audioModalController,
    onClose: () => { audioModalTarget.value = null; },
    // The modal NEVER talks to a file dialog itself (D-02/D-03): the intent
    // leaves through this port WITH its mode (append = fresh clip, replace =
    // the selected clip's source) and opens the shared gallery in audio mode.
    onImportRequest: (mode: 'append' | 'replace') => {
      audioImportMode.value = mode;
      void audioPicker.openPicker();
    },
    // 261009-6ee one-switch law: the modal carries no preview props anymore.
    // The main-app-audio preview surface is the STRIP's Audio Preview toggle
    // (audioPreviewEnabled / handleAudioPreviewToggle passed to the workflow
    // strip below) — same session signal, untouched here.
  };
  /* ---- 52.5-01b Task 3 (D-04/E3): peaks ensure on reopen ----------------
     Peaks are cached at import (handleConfirmAudioPicker); after save/reopen
     the cache is cold and the band must still draw (E3 populated on reopen).
     This re-derives them through the EXISTING machinery — assetUrl fetch →
     audioEngine.decode → computeWaveformPeaks, keyed by sourceId (D-04: no
     new decode path; a clipId-keyed buffer from monitor prepare is reused when
     present). 261008-ig1: runs for EVERY distinct sourceId in `audios[]` —
     duplicates share one cached decode (source-keyed law, never clip-keyed).
     Fail-closed: any failure leaves the cache empty → no stain, and the modal
     carries the error copy. Termination: one in-flight ensure per sourceId
     (Set ref guard), early return on cache hit / missing URL; the effect
     re-runs only on launch/document/section identity changes — never a loop. ---- */
  const soundPeaksEnsureRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!launchContext) return undefined;
    const audios = getEfxPaintDocument(launchContext.layerId)?.audios ?? [];
    // One ensure per distinct source — the peaks cache is source-keyed.
    const pendingSources = [...new Set(audios.map((clip) => clip.sourceId))]
      .filter((sourceId) => audioPeaksCache.get(sourceId) === undefined
        && !soundPeaksEnsureRef.current.has(sourceId));
    if (pendingSources.length === 0) return undefined;
    // UAT round 5 (reopen): the routed documentAudio section is the preferred
    // URL source, but it is not the ONLY one. After a project close/reopen the
    // clip and its gallery entry survive while the section may never be routed
    // to this child window — the band then stayed empty until a manual Replace
    // re-warmed the cache. Fall back to the bare sourcePath (261009-ofk: the
    // absolute disk path, resolved through assetUrl — no projectRoot join).
    const section = efxPaintDocumentAudioStore.section.value;
    for (const sourceId of pendingSources) soundPeaksEnsureRef.current.add(sourceId);
    void (async () => {
      try {
        for (const sourceId of pendingSources) {
          const clip = audios.find((entry) => entry.sourceId === sourceId);
          if (!clip) continue;
          const sectionEntry = section?.clips.find((ref) => ref.clipId === clip.id) ?? null;
          const sectionUrl = sectionEntry ? sectionEntry.assetUrl : null;
          // 261009-ofk: sourcePath is absolute — the bare path is the URL.
          const fallbackUrl = assetUrl(clip.sourcePath);
          const sourceUrl = sectionUrl ?? fallbackUrl;
          if (sourceUrl === null) continue;
          try {
            let buffer = audioEngine.getBuffer(sourceId) ?? audioEngine.getBuffer(clip.id);
            if (!buffer) {
              const response = await fetch(sourceUrl);
              if (!response.ok) throw new Error(`efxasset fetch failed (status ${response.status})`);
              buffer = await audioEngine.decode(sourceId, await response.arrayBuffer());
            }
            if (audioPeaksCache.get(sourceId) === undefined) {
              audioPeaksCache.set(sourceId, computeWaveformPeaks(buffer), Math.max(1, Math.ceil(buffer.duration * (launchContext?.fps ?? efxPaintDocumentAudioStore.getFps()))));
            }
          } catch {
            // E3 error state: fail-closed — cache stays empty, band stays plain.
          }
        }
      } finally {
        for (const sourceId of pendingSources) soundPeaksEnsureRef.current.delete(sourceId);
      }
    })();
    return undefined;
  }, [launchContext, efxPaintVersion.value, efxPaintDocumentAudioStore.section.value, audioProjectDir.value]);
  /** Gesture settle port for the band (D-08/D-09): dragged start/in/out land
   *  through the per-clip store door every modal commit uses (T-52.5-12/13).
   *  Returns whether the door accepted the write — rejected or identical
   *  values leave the prior accepted span authoritative (the strip restores
   *  its preview in that case). */
  const handleDocumentSoundGestureSettle = (patch: SoundBandGesturePatch): boolean => {
    const layerId = launchContext?.layerId;
    if (!layerId) return false;
    // 261008-ig1 Task 2: route by the gesture session's clipId — NEVER the
    // list head (D-01/D-02). Fail-closed on an unknown id.
    const current = getEfxPaintDocument(layerId)?.audios.find((clip) => clip.id === patch.clipId);
    if (!current) return false;
    if (patch.kind === 'duplicate') {
      // 261008-ig1 Task 3 (D-03): the bare-alt clone append — a FRESH id over
      // the SAME sourceId (peaks + gallery stay source-keyed: no second bytes
      // copy / gallery row / audio/ path), geometry+settings copied with the
      // dragged startFrame applied, the ORIGINAL never touched. The user is
      // now manipulating the new clip, so selection lands on it (handler
      // write; the commit itself is settle-on-release, never mid-drag).
      const duplicate = { ...buildDuplicatedSoundClip(current), startFrame: patch.startFrame ?? current.startFrame };
      const appended = addDocumentSound(layerId, duplicate);
      if (appended.ok) selectedSoundId.value = duplicate.id;
      return appended.ok;
    }
    // Move/trim keep the Task 2 routing untouched: a geometry patch on the
    // gesture's own clip.
    return patchDocumentSound(layerId, patch.clipId, {
      startFrame: patch.startFrame ?? current.startFrame,
      inFrame: patch.inFrame ?? current.inFrame,
      outFrame: patch.outFrame ?? current.outFrame,
    }).ok;
  };
  /** Band/launcher resolution — the render-body version read subscribes the
   *  Studio to sound-member edits (efx-preact-reactivity rule 5: rare,
   *  meaningful bumps — never per frame). 261008-ig1 Task 2: the FULL clip
   *  list (D-01, array order canonical). */
  const resolveDocumentAudios = (): readonly DocumentSoundClip[] => {
    efxPaintVersion.value;
    if (!launchContext) return [];
    return getEfxPaintDocument(launchContext.layerId)?.audios ?? [];
  };
  /** Reveal a clip band: select it and issue one {frame, nonce} positioning —
   *  the strip repositions once per nonce on the qad math and never snaps a
   *  manual scroll back (261008-ig1 Task 2). */
  const revealSoundClip = (clip: DocumentSoundClip): void => {
    selectedSoundId.value = clip.id;
    const previous = revealRequest.peek();
    revealRequest.value = {
      frame: clip.startFrame,
      nonce: (previous?.nonce ?? 0) + 1,
    };
  };
  // 66-02 (D-04, D-05, D-06, D-07, D-14): the Paint button's availability matrix
  // resolved from live Studio state — the dialog binds it to the native
  // disabled attribute and title, and the handler keeps its own call-time
  // fail-closed guards.
  const referenceDialogLayerId = launchContext?.layerId ?? null;
  const referenceDialogTrackId = studioActiveTrackId();
  const referenceDialogPhotoReference = referenceDialogLayerId === null
    ? null
    : getEfxPaintDocument(referenceDialogLayerId)?.photoReference ?? null;
  const referencePaintHasSource = (referenceDialogPhotoReference?.sourceFrameRefs.length ?? 0) > 0;
  const referencePaintSourceVerdict = referenceDialogLayerId === null
    ? null
    : physicPaintStore.getReferenceSourceFrameVerdict(referenceDialogLayerId, currentFrame);
  const referencePaintSourceMissing = referencePaintHasSource && referenceDialogLayerId !== null
    && referencePaintSourceVerdict === null;
  // Phase 67 PROJ-13 (D-02): a decal set always carries a Height map — relief
  // depth is only offered when the live verdict ref names a converted decal set.
  const referencePaintReliefDepthAvailable = referencePaintSourceVerdict !== null && imageStore.decalSets.value.some((set) => set.id === referencePaintSourceVerdict.ref);
  const referencePaintRenderSource = referenceDialogLayerId !== null && currentFrameSelectionKind === 'real-key'
    ? physicPaintStore.getRotoPhysicalRenderSource(referenceDialogLayerId, referenceDialogTrackId, currentFrame)
    : null;
  const referencePaintKeyPixelsAvailable = referencePaintRenderSource?.kind === 'real'
    && referencePaintRenderSource.renderedFrame.bytes !== undefined;
  const referencePaintVisibleInStudio = referenceDialogPhotoReference?.visibleInStudio ?? false;
  const referencePaintOpacityPercent = Math.round((referenceDialogPhotoReference?.opacity ?? 0) * 100);
  // 66-07 (CR-01): decode readiness is a gated narrow leaf probe, never a
  // render-body getDecodedImage call. The shared store decode bumps
  // physicPaintVersion and latches a failed token terminally (66-07 store
  // latch), so publishing through the probe signal cannot re-arm a decode
  // loop; gate-off surfaces report 'ready' so HIDDEN_REASON still wins.
  const referencePaintDecodeGate = referenceDialogOpen.value && referencePaintVisibleInStudio;
  const referencePaintSourceBytes = referencePaintSourceVerdict?.bytes ?? null;
  const referencePaintDecodeProbe = useSignal<{ bytes: Uint8Array | null; status: ReferenceDecodeStatus; imageSize: { width: number; height: number } | null }>({
    bytes: null,
    status: 'pending',
    imageSize: null,
  });
  useEffect(() => {
    if (!referencePaintDecodeGate || referencePaintSourceBytes === null) return;
    const bitmap = physicPaintStore.getDecodedImage(referencePaintSourceBytes);
    const status = physicPaintStore.getDecodedImageStatus(referencePaintSourceBytes);
    const imageSize = bitmap ? { width: bitmap.width, height: bitmap.height } : null;
    const probe = referencePaintDecodeProbe.peek();
    if (
      probe.bytes !== referencePaintSourceBytes
      || probe.status !== status
      || probe.imageSize?.width !== imageSize?.width
      || probe.imageSize?.height !== imageSize?.height
    ) {
      referencePaintDecodeProbe.value = { bytes: referencePaintSourceBytes, status, imageSize };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the store version
    // clock inside the dep array re-fires the probe when the decode settles
    // (narrow leaf subscription, never the Studio root)
  }, [referencePaintDecodeGate, referencePaintSourceBytes, physicPaintVersion.value]);
  const referencePaintReferenceImageSize = referencePaintDecodeProbe.value.bytes === referencePaintSourceBytes
    ? referencePaintDecodeProbe.value.imageSize
    : null;
  const referencePaintReferenceDecode: ReferenceDecodeStatus = !referencePaintDecodeGate
    ? 'ready'
    : referencePaintDecodeProbe.value.bytes === referencePaintSourceBytes
      ? referencePaintDecodeProbe.value.status
      : 'pending';
  const referencePaintMutationLocked = isPhysicalMutationLocked()
    || rotoScript.applying.peek()
    || rotoScript.mutationLocked.peek()
    || rotoCachedPlayback.isActive;
  const referencePaintAvailability = resolveReferencePaintPresentation({
    hasSource: referencePaintHasSource,
    sourceMissing: referencePaintSourceMissing,
    referenceDecodeStatus: referencePaintReferenceDecode,
    cellKind: currentFrameSelectionKind,
    keyPixelsAvailable: referencePaintKeyPixelsAvailable,
    visibleInStudio: referencePaintVisibleInStudio,
    opacityPercent: referencePaintOpacityPercent,
    isPlaying,
    readyToApply,
    mutationLocked: referencePaintMutationLocked,
  });
  // quick 261218-vgz UAT round 4: opening the dialog auto-switches the
  // Visibility toggle on when a source image is selected, so the reference
  // ghost comes back without a manual flip.
  // quick 261230-fe1: opening the Photo Reference dialog closes the Document sound modal.
  const openReferenceDialog = () => {
    referenceDialogOpen.value = true;
    audioModalTarget.value = null;
    const launch = launchContextRef.current;
    if (launch === null) return;
    const track = getEfxPaintDocument(launch.layerId)?.photoReference ?? null;
    if (track !== null && track.sourceFrameRefs.length > 0) {
      setPhotoReferenceVisible(launch.layerId, true);
    }
  };
  // quick 261218-vgz UAT round 3: closing the dialog (X, Escape, camera-icon
  // toggle) switches both toggles off — geometry re-locks to Paint mode and
  // the reference ghost hides — the same state the Paint action leaves behind.
  const closeReferenceDialog = () => {
    referenceDialogOpen.value = false;
    const launch = launchContextRef.current;
    if (launch === null) return;
    setPhotoReferenceTransformLocked(launch.layerId, true);
    setPhotoReferenceVisible(launch.layerId, false);
  };
  // 50-UAT (modal redesign): the floating Photo Reference dialog bundle — the
  // dialog reads the document through the SAME identity-stable store ports and
  // re-resolves on every document mutation (efxPaintVersion) so its controls
  // always reflect accepted state. The camera icon opens it; Escape/X close it;
  // the Import/Replace source button opens the reference picker behind it.
  const referenceDialog = referenceDialogPropsMemo.resolve(
    [
      referenceDialogOpen.value,
      launchContext?.layerId,
      efxPaintVersion.value,
      photoReferenceSectionPortsRef.current,
      referencePicker,
      currentFrame,
      currentFrameSelectionKind,
      referencePaintHasSource,
      referencePaintSourceMissing,
      referencePaintReferenceDecode,
      referencePaintKeyPixelsAvailable,
      referencePaintVisibleInStudio,
      referencePaintOpacityPercent,
      referencePaintReliefDepthAvailable,
      isPlaying,
      readyToApply,
      referencePaintMutationLocked,
      aquarelleStrokesRevision.value,
      aquarellePhotoDesignation.value,
      handleDesignatePhotoObject,
      handleDeletePhotoPlacement,
      referencePaintReferenceImageSize,
    ],
    () => ({
      open: referenceDialogOpen.value,
      layerId: launchContext?.layerId ?? null,
      ports: photoReferenceSectionPortsRef.current,
      onClose: closeReferenceDialog,
      onImportSource: () => referencePicker.openPicker(),
      onPaint: () => { void referencePaintImplRef.current(); },
      paintAvailability: referencePaintAvailability,
      reliefDepthAvailable: referencePaintReliefDepthAvailable,
      referenceImageSize: referencePaintReferenceImageSize,
      photoObjectFrame: currentFrame,
      photoObjectRows: listPhotoObjectRows(currentFrame),
      designatedPhotoId: getColourReferencePhotoEvent(currentFrame)?.photoId ?? null,
      onDesignatePhotoObject: handleDesignatePhotoObject,
      onDeletePhotoObject: handleDeletePhotoPlacement,
    }),
  );
  // 261022-o2a: the floating Script picker bundle. `open` is derived from the
  // intent signal; the intent itself travels as a plain value (a null intent
  // resolves the harmless default while the dialog stays closed). The picker
  // reads the library live, so only visibility/intent re-resolve the memo.
  const scriptPickerDialog = scriptPickerDialogPropsMemo.resolve(
    [scriptPickerIntent.value, rotoScriptLibrary],
    () => ({
      open: scriptPickerIntent.value !== null,
      intent: scriptPickerIntent.peek() ?? 'load-apply',
      library: rotoScriptLibrary,
      onPick: handleScriptPickerPick,
      onClose: closeScriptPicker,
    }),
  );
  // quick 261024-p5q: the Stroke Settings dialog bundle. Callbacks only — this
  // body NEVER reads the stroke-selection signals (the dialog leaf subscribes
  // them). 261027-klx: Water color is the only module, so the Brush bundle (and
  // its move-tool close path) is gone.
  const strokeSettingsDialog = strokeSettingsDialogPropsMemo.resolve(
    [
      settings.tool,
      launchContext?.startFrame ?? 0,
      canvasWidth,
      canvasHeight,
      // quick 261130-rvr (UAT fix): the rows' hidden state, serials and stack
      // positions come from the record through `bundle.listStrokes`, never from
      // this bundle's own fields. The identity memo must therefore mint a NEW
      // bundle on every script revision — without this dep the memoized dialog
      // kept its stale rows: an eye click re-baked the sheet (the stroke really
      // went hidden) but the icon never flipped, and the next click recomputed
      // "hide" from the stale row and refused as a zero-change no-op.
      aquarelleStrokesRevision.value,
      handleAquarelleAppearanceStrokes,
      handleAquarelleCurveModeStrokes,
      handleAquarelleMoveStrokes,
      handleAquarelleTransformStrokes,
      handleAquarellePlaceStroke,
      handleAquarelleDeleteStrokes,
      handleAquarelleDuplicateStrokes,
      handleAquarelleVisibilityStrokes,
      // 261101-o2m: the Draft strip's two engine seams — the entry arm and
      // the ONE recompute. Stable useCallbacks, so the memo identity holds.
      settleDraftScript,
      armDraftBase,
      // 61-19 (G-8): the Anchor width write now routes through the shared
      // path-edit commit, so that stable useCallback joins the bundle's deps.
      commitAquarelleVectorPathEdit,
      // 62-02 (D-03 / D-10): the painted entrance's classification read and
      // its lazy entry action — both stable useCallbacks.
      readCurveEntry,
      enterPaintedCurve,
      aquarellePhotoDesignation.value,
      handleDesignatePhotoObject,
      handleDeletePhotoPlacement,
    ],
    () => {
      const playFrame = launchContextRef.current?.startFrame ?? 0;
      const canvasSize = { width: canvasWidth, height: canvasHeight };
      const bundle: StrokeSettingsDialogBundle = {
        module: 'watercolor',
        // Water color's edition surface is Select mode, never a Move tool.
        brushMoveActive: false,
        playFrame,
        canvasSize,
        listStrokes: (frame, size) => listSelectableAquarelleStrokes(frame, size),
        // 261210-mto: the sheet's Tool select routes its type scope through
        // the ONE selection setter (the selection is pruned to the new scope,
        // the finer filters reset on a real compare-then-write change). The
        // bundle's own listing above stays UNFILTERED ('all') because the
        // dialog owns the scope; the setter is a module function, so the
        // identity memo above gains no dependency.
        setStrokeTypeFilter: setAquarelleStrokeTypeFilter,
        // 61-31 (G-20): the curve reading needs the recorded stroke's mode and
        // whether it carries a path at all. Both obey the sparse-field contract:
        // an absent key stays absent.
        readAppearance: (ids, frame) => readAquarelleStrokeAppearance(ids, frame).map((appearance) => {
          const stroke = getRecordedAquarelleStroke(appearance.mutationId);
          if (stroke === undefined) return appearance;
          return {
            ...appearance,
            ...(stroke.curveMode === undefined ? {} : { curveMode: stroke.curveMode }),
            vector: stroke.anchors !== undefined,
          };
        }),
        applyAppearance: (ids, patch: ScriptStrokeAppearancePatch) =>
          handleAquarelleAppearanceStrokes(ids, patch),
        // 61-31 (G-20): the Curve row's ONE commit seam. The vector strokes of
        // the selection are written by one `beginAquarelleCurveModeEdit`, so
        // the batch is one undo entry and the seed salts are untouched.
        applyCurveMode: (ids, mode) => handleAquarelleCurveModeStrokes(ids, mode),
        moveStrokes: (ids, dxPx, dyPx) => handleAquarelleMoveStrokes(ids, dxPx, dyPx),
        transformStrokes: (ids, transform) => handleAquarelleTransformStrokes(ids, transform),
        // 61-11 (VEC-02 / VEC-03): the vector gate and the Anchor width
        // reading's ONE read seam. The dialog never touches the record store —
        // a single non-vector selection (or a malformed path) resolves null,
        // which is exactly what disables the entrance.
        readVectorAnchors: (ids) => {
          if (ids.length !== 1) return null;
          const stroke = getRecordedAquarelleStroke(ids[0]!);
          if (!stroke) return null;
          return normaliseAquarelleAnchors(stroke.anchors) ?? null;
        },
        // 62-02 (D-03 / D-10): the painted entrance. The render-body read
        // classifies ONE recorded stroke and never fits; the click entry arms
        // the base, fits lazily and opens the latch through these callbacks —
        // the dialog leaf stays engine-free and store-free.
        readCurveEntry,
        enterPaintedCurve,
        // 61-11 (VEC-03 / T-61-38) + 61-19 (G-5): the Anchor width commit. The
        // target comes from the OPEN path edit — never `ids[0]` — because the
        // anchor indices belong to that edit; a mismatch or absent edit refuses.
        // The write routes through the shared path-edit commit so a multi-anchor
        // change is ONE undo entry and ONE re-bake — never one per anchor.
        applyAnchorWidths: (ids, value) => {
          const target = resolveAnchorWidthTarget({
            ids,
            pathEditMutationId: vectorPathSession.pathEditMutationId.peek(),
          });
          if (target === null) return false;
          const stroke = getRecordedAquarelleStroke(target);
          if (!stroke) return false;
          const anchors = normaliseAquarelleAnchors(stroke.anchors);
          if (!anchors) return false;
          const next = buildAnchorWidthCommit(
            anchors,
            vectorPathSession.vectorAnchorSelection.peek(),
            value,
          );
          // quick 261112-i6d: the width sibling of the shipped colour CR-01
          // no-op law (261112-hfk). An unchanged list exits the commit with the
          // same null edit id as a refusal, so typing a value above the ceiling
          // while the stored factor already sits on it would publish the false
          // "Vertex size not applied" banner. Return BEFORE the commit; the
          // genuine-refusal publication below stays byte-identical.
          if (anchorsEqual(anchors, next)) return true;
          return commitAquarelleVectorPathEdit(target, next).then((editId) => editId !== null);
        },
        // 261112-i6d: the Corner row's commit. It shares the Vertex size
        // control's target and anchor selection, and writes through the SAME
        // path-edit commit, so the row and the Alt+click gesture can never
        // disagree about the shape or mint two undo entries for one change.
        applyAnchorCorners: (ids, state) => {
          const target = resolveAnchorWidthTarget({
            ids,
            pathEditMutationId: vectorPathSession.pathEditMutationId.peek(),
          });
          if (target === null) return false;
          const stroke = getRecordedAquarelleStroke(target);
          if (!stroke) return false;
          const anchors = normaliseAquarelleAnchors(stroke.anchors);
          if (!anchors) return false;
          const next = buildAnchorCornerCommit(
            anchors,
            vectorPathSession.vectorAnchorSelection.peek(),
            state,
          );
          // Same no-op law as the width and colour commits: an unchanged list
          // returns the input reference and must not publish a refusal.
          if (next === anchors) return true;
          return commitAquarelleVectorPathEdit(target, next).then((editId) => editId !== null);
        },
        // 61-27 (IN-03): the sheet's ONE refusal channel. A commit the open
        // path edit's target check declined publishes its reason through the
        // shared capsule, so the knob snap-back is explained. It claims NO
        // ownership — that flag belongs to the script-apply surface, and
        // claiming it here would swallow that surface's own message.
        publishRefusal: (message) => {
          setApplyMessage(message);
          setApplyStatus('error');
          setLastError(message);
        },
        reorderStroke: (mutationId, positionFromTop) => handleAquarellePlaceStroke(mutationId, positionFromTop),
        // 261101-jmm: the sheet's row/global trash uses the SAME handler as
        // Backspace/Delete — one undoable edit, one re-bake, the frame guards
        // intact. The dialog never touches the engine.
        deleteStrokes: (ids) => handleAquarelleDeleteStrokes(ids),
        // quick 261217-s2u: the List tab's photo-object rows, designation and
        // delete route through the frame-scoped handlers (D-05/D-06).
        listPhotoObjects: (playFrame) => listPhotoObjectRows(playFrame),
        designatePhotoObject: (photoId) => handleDesignatePhotoObject(photoId),
        deletePhotoObject: (photoId) => handleDeletePhotoPlacement(photoId),
        // quick 261116-u63: Duplicate shares the trash's row/header call shape
        // — the row passes its own id, the header the whole selection — and
        // mints ONE undoable edit + ONE re-bake. The dialog never touches the
        // engine.
        duplicateStrokes: (ids) => handleAquarelleDuplicateStrokes(ids),
        // quick 261130-rvr: the row eye hides/shows its own stroke through
        // the SAME re-bake pipeline — one undoable script edit, the frame
        // guards intact, the seed never re-rolled. The dialog never touches
        // the engine.
        setStrokesHidden: (ids, hidden) => handleAquarelleVisibilityStrokes(ids, hidden),
        // 261029-eur UAT: close LEAVES the surface — the same result as
        // releasing Cmd or toggling the rail Select off, so painting resumes
        // with the paint tool that was active. `keepOpenOnEmpty` only keeps the
        // sheet up while the surface IS active (an empty filtered set).
        closeMoveMode: () => {
          if (aquarelleSelectMode.peek()) toggleAquarelleSelectMode();
        },
        keepOpenOnEmpty: true,
        // 261101-o2m: the strip's Draft switch. ON awaits the pre-edit base
        // arming; OFF routes through the ONE recompute (never a raw write).
        settleDraft: () => settleDraftScript(),
        armDraft: () => armDraftBase(),
      };
      return bundle;
    },
  );
  // quick 261230-fe1: the Document sound modal and the Photo Reference dialog
  // are mutually exclusive — every sound-modal open path routes through here
  // (canvas-stack Document sound toggle, sidebar Audio row click, timeline
  // sound-band dblclick). The referenceDialogOpen.peek() guard means an
  // already-closed reference dialog costs no store write; the close goes
  // through the ONE close path closeReferenceDialog, so the reference ghost
  // hides and geometry re-locks exactly as an X/Escape close. Callbacks only —
  // never call it during render (the ports ref initialises earlier; its arrow
  // runs on click after this const is initialised).
  const openAudioModal = (clipId: string) => {
    if (referenceDialogOpen.peek()) closeReferenceDialog();
    audioModalTarget.value = clipId;
  };
  // quick 261218-vgz UAT round 6: the Document sound launcher moved from the
  // timeline strip into the canvas action stack (under Photo reference). The
  // toggle is unchanged: opens the single-clip editor — auto-selecting the
  // first clip when nothing valid is selected, the empty state at zero clips —
  // and a second click closes it (round 5).
  const toggleDocumentSoundModal = () => {
    if (audioModalTarget.peek() !== null) {
      audioModalTarget.value = null;
      return;
    }
    const audios = resolveDocumentAudios();
    if (audios.length === 0) {
      openAudioModal('');
    } else {
      const current = selectedSoundId.peek();
      if (current === null || !audios.some((clip) => clip.id === current)) {
        selectedSoundId.value = audios[0].id;
      }
      openAudioModal(selectedSoundId.peek() ?? '');
    }
  };
  const viewModel = usePhysicsPaintStudioViewModel({
    layout,
    topBar,
    toolRail,
    canvas: canvasStack,
    rightPanel,
    playScriptDialog,
    railConversionDialog,
    referenceDialog,
    scriptPickerDialog,
    strokeSettingsDialog,
    // 261107-qgj: the floating Motion modal's bundle (signal reference) and its
    // ONE close path, which clears the property AND the Motion-key selection.
    railMotionDialog: rotoTimelineActions.railMotionDialog,
    onCloseRailMotionDialog: rotoTimelineActions.clearRailMotionSelection,
    workflow: {
        layerId: multiTrackRowBundle.layerId,
        tracks: multiTrackRowBundle.tracks,
        activeTrackId: multiTrackRowBundle.activeTrackId,
        background: multiTrackRowBundle.background,
        // 52.5-01b Task 3 (D-02/D-06/D-07/D-08) + 261008-ig1 Task 2: the
        // sound band — the full clip list (resolveDocumentAudios subscribes
        // this bundle to sound-member edits), a band dblclick targets THAT
        // clip, reveals ride the nonce-keyed positioning, and the gesture
        // settle routes every dragged start/in/out through the per-clip store
        // door. quick 261218-vgz UAT round 6: the launcher moved to the canvas
        // action stack (documentSoundAction).
        documentAudios: resolveDocumentAudios(),
        selectedSoundId,
        onDocumentSoundDblClick: (clipId: string) => {
          selectedSoundId.value = clipId;
          openAudioModal(clipId);
        },
        onDocumentSoundSettle: handleDocumentSoundGestureSettle,
        revealRequest: revealRequest.value,
        onSelectTrack: multiTrackRowBundle.onSelectTrack,
        onAddTrack: multiTrackRowBundle.onAddTrack,
        onToggleTrackVisible: multiTrackRowBundle.onToggleTrackVisible,
        onToggleBlend: multiTrackRowBundle.onToggleBlend,
        onRenameTrack: multiTrackRowBundle.onRenameTrack,
        onDuplicateTrack: multiTrackRowBundle.onDuplicateTrack,
        onDeleteTrack: multiTrackRowBundle.onDeleteTrack,
        onReorderTrack: multiTrackRowBundle.onReorderTrack,
        // 49-05 (Task 1, S1): the locked Bg row's Import control opens the
        // 49-04 picker swap — the engine canvas stays mounted underneath.
        onImportBackground: () => backgroundPicker.openPicker(),
        // 49-05 (Task 2, S4): a click on a Bg clip rail routes clip selection
        // to the right-panel `Background Clip` section (consumed by 49-06).
        onSelectBackgroundClip: multiTrackRowBundle.onSelectBackgroundClip,
        // 49-06 (UAT round 9): the selected Bg clip id + placement frame MUST
        // be forwarded here too — the strip/row read them to paint the orange
        // selected rail and the placement marker. Dropping them (as rounds 1-8
        // did) makes the rail never render selected no matter how the user
        // clicks, drags, or resizes.
        onSelectBackgroundFrame: multiTrackRowBundle.onSelectBackgroundFrame,
        selectedBackgroundClipId: multiTrackRowBundle.selectedBackgroundClipId,
        backgroundPlacementFrame: multiTrackRowBundle.backgroundPlacementFrame,
        // 47 close-out UAT round 7: the one-click cross-track selection intents
        // — an EXPLICIT field list, so a bundle field that isn't forwarded here
        // silently dies (rounds 5-7's intents were computed but dropped, and
        // rail clicks were swallowed by the wrapper's stopPropagation).
        onSelectTrackFrame: multiTrackRowBundle.onSelectTrackFrame,
        onSelectTrackRail: multiTrackRowBundle.onSelectTrackRail,
        workflowLabel: launchContext?.workflowLabel,
        currentFrame, timelineOpenFrame: launchContext?.startFrame ?? null, isPlaying, ready: readyToApply, occupiedRotoFrames: timelineOccupiedRotoFrames, savedRotoFrames: timelineSavedRotoFrames, cachedRotoFrames: timelineCachedRotoFrames,
        keyActionInFlight: rotoKeyUtilities.keyActionInFlight || rotoScriptNavigationLocked, mutationLocked, rotoCachedPlaybackAvailable, rotoCachedPlaybackStatus: rotoCachedPlayback.status, rotoCachedPlaybackLoop: rotoCachedPlayback.loop, rotoCachedPlaybackFps: rotoCachedPlayback.fps, projectFps: previewFps, isRotoCachedPlaybackActive: rotoCachedPlayback.isActive,
        // 38.1-D-01: the per-tick playback signal passes through as a signal
        // reference (never .value-read here); only the nav-pill current-frame
        // output child subscribes to it, during active playback only.
        rotoCachedPlaybackTick: rotoCachedPlayback.playbackTick,
        onToggleRotoPlayback: handleToggleRotoPlayback, onRotoPlaybackLoopChange: setRotoPlaybackLoop, onRotoPlaybackFpsChange: setRotoPlaybackFps, rotoInterpolationEnabled: rotoInterpolationState.enabled, rotoInterpolationMode: rotoInterpolationState.mode, rotoInterpolationPending: physicalEditCoordinator.pendingOperationId.value !== null,
        // 41-04 (D-12..D-14): session-local Audio Preview toggle. The .value
        // read subscribes this bundle like the sibling signal reads above; the
        // intent routes through the monitor funnel for immediate effect.
        audioPreviewEnabled: audioPreviewEnabled.value, onAudioPreviewToggle: handleAudioPreviewToggle,
        onRotoInterpolationModeChange: handleRotoInterpolationModeChange,
        // quick-261025-awl (D-04): the Raster header action. The stable callback
        // and the ownership SIGNAL REFERENCE keep the static-chrome memo intact;
        // only the strip's Raster leaf reads .value.
        onRasterKey: handleRasterKeyRequest, frameScriptOwner: rasterKeyOwner,
        // quick-261101-f5v: the rail scope rides the same shape — a stable
        // callback plus the rail target as a SIGNAL REFERENCE.
        onRasterRail: handleRasterRailRequest, rasterRailTarget,
        onDuplicateRotoKey: duplicateRotoKey, onAddRotoKey: addRotoKey, onCreateRotoKeyRail: handleCreateRotoKeyRail, onInsertRotoFrame: rotoPhysicalActions.insertRotoFrame, onDeleteRotoFrame: rotoPhysicalActions.deleteRotoFrame, rotoPhysicalActions, publishDocumentSync: async () => {
          documentSyncDirty.value = true;
          await flushDocumentSyncRef.current();
        }, onCopyRotoFrame: copyRotoFrame, onCutRotoFrame: cutRotoFrame, onScissorKeyRail: rotoPhysicalActions.scissorKeyRail, onPasteRotoFrame: pasteRotoFrame, rotoClipboardMode: rotoClipboardMode.value, onRotoClipboardModeChange: handleRotoClipboardModeChange, rotoKeyRecords, rotoLoopClips, rotoIncomingInterpolationBreakKeyIds, rotoPhysicalCells: rotoTimelineModel.physicalCells.value, rotoLoopResolutionContext: loopResolutionContext, rotoLoopPresentations: loopPresentations, selectedRotoLoopClipIds: effectiveSelectedLoopClipIds, railSetMemberLoopIds: effectiveRailSetMembers
          .filter((member): member is { kind: 'loop'; loopId: string } => member.kind === 'loop')
          .map((member) => member.loopId), railSetAnchorLoopId: effectiveRailSetMembers[0]?.kind === 'loop' ? effectiveRailSetMembers[0].loopId : null, railSetMemberKeyRailIds: effectiveRailSetMembers
          .filter((member): member is { kind: 'key-rail'; firstKeyId: string } => member.kind === 'key-rail')
          .map((member) => member.firstKeyId), railSetAnchorKeyRailId, selectedRotoKeyRail: effectiveSelectedRotoKeyRail, linkedRotoLoopClipIds: linkedRotoGroups.map((group) => group.loopId), linkedRotoActionName: selectedAction?.name ?? null, onSelectRotoLoopClip: handleSelectRotoLoopClip, onSelectRotoKeyRail: handleSelectRotoKeyRail, onOpenRotoLoopEdit: handleOpenRotoLoopEdit, onOpenKeyRailCycleEdit: handleOpenRotoKeyRailCycleEdit, onRotoKeyRailDragRejected: handleRotoKeyRailDragRejected, rotoParentEndExclusive: launchContext ? physicPaintStore.getRotoPhysicalCapacity(launchContext.layerId, trackIdOfLaunch(launchContext)) : 0, rotoDragContextKey: launchContext ? `${launchContext.layerId}:${launchContext.operationId}` : 'none', hasCopiedRotoKey: rotoSession.copiedKey.value !== null, rotoKeyState: effectiveRotoKeyState,
        // Multi-selection gestures (37-04; D-01/D-02): keyId intents routed
        // through the pure 37-02 reducers over the store-ordered identity
        // list. Selection-only changes publish no status entry (UI-SPEC).
        rotoSelectedKeyIds: selectedKeyIds.value,
        rotoPrimarySelectedKeyId: selectedKeyId.value,
        rotoSpacingSelection: effectiveRotoSpacingSelection,
        onSelectRotoSpacingProxy: handleSelectRotoSpacingProxy,
        onClearRotoSpacingSelection: handleClearRotoSpacingSelection,
        onClearRotoKeySelection: handleClearRotoKeySelection,
        onToggleRotoKeySelection: handleToggleRotoKeySelection,
        onCollapseRotoSelectionToKey: handleCollapseRotoSelectionToKey,
        // Shift-click range selection (37-04; D-01): contiguous real-key range
        // from the anchor to the clicked key through the 37-02 range reducer.
        // Anchor fallback: a null anchor resolves to the current editing key.
        // The clicked key becomes current (flagged for 37-05 native UAT).
        onExtendRotoKeySelection: handleExtendRotoKeySelection,
        onSelectAllRotoKeys: selectAllRotoKeys,
        // Release-time group-drag reject publication (37-04; D-26): concise
        // UI-SPEC copy to the capsule (36.15 D-15 single-owner arbitration),
        // full resolver detail to the surviving diagnostic channel, mirroring
        // the coordinator's logDiagnostic console style.
        onRotoGroupDragRejected: handleRotoGroupDragRejected,
        // 43.5-05: push rejection copy publisher — the same status channel the
        // Key Rail / Group rejections use.
        onRotoPushDragRejected: handleRotoPushDragRejected,
        // 43.6-03: batch Move rejection copy publisher + the explicit set
        // members in Plan 01 canonical order (D-17 — the strip never re-derives
        // membership).
        onRotoRailSetMoveRejected: handleRotoRailSetMoveRejected,
        railSetMoveMembers,
        rotoScript,
        // 260905-dso: the relocated buffer Apply/Clear ports — identity-stable
        // useCallbacks plus the library mutation-lock signal reference (the
        // strip reads .value in render, so the memo stays cacheable).
        onApplyScript: handleApplyScript,
        onDiscardScript: handleDiscardScript,
        rotoScriptActionMutationDisabledReason: rotoScriptLibrary.actionMutationDisabledReason,
        // 261022-ne3/261022-o2a: the cloned Tools-popover Scripts + Living
        // Script ports — stable callbacks plus signal references read in the
        // strip's render body. Delete/Refresh are not cloned here anymore.
        onSaveScript: handleSaveScript,
        // 261022-o2a: Tools Load + Apply / Create Rail open the floating Script
        // picker; the picker rows are the UNFILTERED project Script library.
        onOpenScriptPicker: openScriptPicker,
        rotoScriptLibraryRows: rotoScriptLibrary.rows,
        onCopyScript: handleCopyScript,
        rotoScriptLibraryAvailability: rotoScriptLibrary.availability,
        statusMessage: isPlaying ? `Previewing ${rotoPlaybackFrameIndex.peek() + 1} / ${rotoPlaybackFrameCount.peek()}` : (applyStatus !== 'success' ? applyMessage : null), statusIsError: applyStatus === 'error', operationResult: operationResult.peek(), warmProgress, onion, onionPreviewFrames, showOnionHiddenDuringPreview: onion.enabled && isPlaying,
        onNavigateToSyncedFrame: handleNavigateToSyncedFrame, onGoToFirstFrame: handleGoToFirstFrame, onGoToPreviousFrame: handleGoToPreviousFrame, onGoToNextFrame: handleGoToNextFrame, onGoToLastFrame: handleGoToLastFrame, onOnionChange: setOnion, onClose: handleWorkflowClose,
        // D-02 amendment (audible scrub): the ruler scrub lifecycle — armed
        // routes the navigation audio funnel to scrub; release stops the
        // snippet and re-anchors at the final frame. G-52-9 drag-gate: the
        // release ALSO runs the single settle navigation (flush, canvas
        // repaint, startFrame propagation, selection, one main-window frame
        // sync) that mid-drag seeks deliberately skip. The scrub feed stays
        // sticky at the final frame (no playhead jump-back) until the
        // startFrame catch-up effect below clears it.
        onScrubStart: () => { scrubActiveRef.current = true; rotoScrubFrameSignal.value = null; },
        onScrubEnd: (frame) => {
          scrubActiveRef.current = false;
          rotoCachedPlayback.scrubEnd(frame);
          publishOperationResult(null);
          void requestRotoFrameNavigationRef.current(frame);
        },
        rotoScrubFrame: rotoScrubFrameSignal,
      },
    status: { shortcutsVisible },
    onCloseShortcuts: () => setShortcutsVisible(false),
    // quick 261218-qrc: the canvas action stack's Photo reference button —
    // 50-UAT (modal redesign): the camera icon opens the floating Photo
    // Reference dialog (the dialog owns Import/Replace/Remove and every
    // setting — no X badge on the icon, 50-UAT round 2). hasReference tints
    // the icon when the track carries at least one source frame.
    photoReferenceAction: {
      hasReference: (multiTrackRowBundle.photoReference?.sourceFrameRefs.length ?? 0) > 0,
      open: referenceDialogOpen.value,
      onOpenReference: () => {
        if (referenceDialogOpen.value) {
          closeReferenceDialog();
          return;
        }
        openReferenceDialog();
      },
    },
    // quick 261218-vgz UAT round 6: the Document sound button moved from the
    // timeline strip into the canvas action stack, right under Photo
    // reference. hasSound tints the icon when any clip exists; open tints it
    // orange while the modal is open; the handler toggles.
    documentSoundAction: {
      hasSound: resolveDocumentAudios().length > 0,
      open: audioModalTarget.value !== null,
      onOpenSound: toggleDocumentSoundModal,
    },
    backgroundPicker: {
      open: backgroundPicker.open.value,
      images: backgroundPicker.images.value,
      projectDir: backgroundPicker.projectDir.value,
      selectedIds: backgroundPicker.selectedIds.value,
      status: backgroundPicker.status.value,
      importing: backgroundPicker.importing.value,
      removing: backgroundPicker.removing.value,
      onToggleSelect: backgroundPicker.toggleSelect,
      onConfirm: handleConfirmBackgroundPicker,
      onCancel: handleCancelBackgroundPicker,
      onImport: backgroundPicker.importImages,
      onRemove: () => { void backgroundPicker.removeSelected(); },
    },
    // 50-03 (S2): the reference picker reuses the same full-area region swap
    // (D-01) with reference-specific copy and a replace-on-confirm handler.
    referencePicker: {
      open: referencePicker.open.value,
      images: referencePicker.images.value,
      projectDir: referencePicker.projectDir.value,
      selectedIds: referencePicker.selectedIds.value,
      status: referencePicker.status.value,
      importing: referencePicker.importing.value,
      removing: referencePicker.removing.value,
      onToggleSelect: referencePicker.toggleSelect,
      onConfirm: handleConfirmReferencePicker,
      onCancel: handleCancelReferencePicker,
      onImport: referencePicker.importImages,
      onRemove: () => { void referencePicker.removeSelected(); },
      title: 'Import reference images',
      kind: 'reference' as const,
      decalRefs: referencePicker.decalRefs.value,
    },
    // 52.5-01b (D-02/D-03): the SAME shared gallery opened with kind 'audio'
    // for the Document sound modal — single Confirm emit, audio dialog filter,
    // filename tiles. The modal rides the pickerOpen step-aside in the view.
    audioPicker: {
      open: audioPicker.open.value,
      images: audioPicker.images.value,
      audioAssets: audioPicker.audioAssets.value,
      projectDir: audioPicker.projectDir.value,
      selectedIds: audioPicker.selectedIds.value,
      status: audioPicker.status.value,
      importing: audioPicker.importing.value,
      onToggleSelect: audioPicker.toggleSelect,
      onConfirm: handleConfirmAudioPicker,
      onCancel: () => audioPicker.cancel(),
      onImport: audioPicker.importImages,
      kind: 'audio' as const,
      title: AUDIO_IMPORT_CTA,
    },
    audioModal,
    // 2026-12-07: the floating Memory sheet's bundle (the retired Memory tab) —
    // identity-stable ref; the sheet reads the live stores on its own
    // debounce/cache interval while open.
    memoryModal: { section: memorySectionRef.current },
  });
  const soleOccurrenceDeleteDialog = soleOccurrenceDeleteTarget === null
    ? null
    : {
        ...soleOccurrenceDeleteTarget,
        groupName: `Group at F${soleOccurrenceDeleteTarget.phaseOrigin}`,
      };
  return (
    <>
      <PhysicsPaintStudioView {...viewModel} operationInFlight={operationInFlight} />
      {soleOccurrenceDeleteDialog ? (
        <div class="physics-paint-group-delete-overlay">
          <div
            ref={soleOccurrenceDeleteDialogRef}
            class="physics-paint-group-delete-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="physics-paint-group-delete-title"
            onKeyDown={handleSoleOccurrenceDeleteDialogKeyDown}
          >
            <header class="physics-paint-group-delete-header">
              <h2 id="physics-paint-group-delete-title">Delete the only frame in “{soleOccurrenceDeleteDialog.groupName}”?</h2>
              <p>This is the Rail’s only frame. Delete Frame will remove the whole Rail and its uniquely owned data. The Script is kept.</p>
            </header>
            {soleOccurrenceDeleteError ? <p class="physics-paint-group-delete-error" role="alert">{soleOccurrenceDeleteError}</p> : null}
            <footer class="physics-paint-group-delete-footer">
              <button ref={soleOccurrenceDeleteCancelRef} type="button" onClick={closeSoleOccurrenceDeleteDialog}>Cancel</button>
              <button type="button" class="destructive" onClick={() => { void handleConfirmSoleOccurrenceDelete(); }}>Delete Frame</button>
            </footer>
          </div>
        </div>
      ) : null}
      {clearConfirmOpen ? (
        <div class="physics-paint-clear-confirm-overlay">
          <div
            ref={clearConfirmDialogRef}
            class="physics-paint-clear-confirm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="physics-paint-clear-confirm-title"
            data-testid="clear-confirm-dialog"
            onKeyDown={handleClearConfirmDialogKeyDown}
          >
            <strong id="physics-paint-clear-confirm-title">Clear the current Roto frame?</strong>
            <span>This removes the frame’s paint and script. It cannot be undone.</span>
            <div>
              <button ref={clearConfirmCancelRef} type="button" data-testid="clear-confirm-cancel" onClick={closeClearConfirm}>Cancel</button>
              <button type="button" class="danger" data-testid="clear-confirm-accept" onClick={handleConfirmClearShortcut}>Clear Frame</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

async function dispatchAndWaitForAcceptedRotoPhysicalEdit<T extends { operationId: string }>(
  pendingOperationId: {
    peek: () => string | null;
    subscribe: (listener: (operationId: string | null) => void) => () => void;
  },
  acceptedOutput: { peek: () => T | null },
  dispatch: () => Promise<boolean>,
): Promise<T | null> {
  let expectedOperationId = pendingOperationId.peek();
  const unsubscribe = pendingOperationId.subscribe((operationId) => {
    if (expectedOperationId === null && operationId !== null) expectedOperationId = operationId;
  });
  try {
    if (!await dispatch() || expectedOperationId === null) return null;
    const deadline = performance.now() + 5_500;
    while (performance.now() < deadline) {
      const accepted = acceptedOutput.peek();
      if (accepted?.operationId === expectedOperationId) return accepted;
      if (pendingOperationId.peek() === null) return null;
      await new Promise<void>((resolve) => window.setTimeout(resolve, 16));
    }
    const accepted = acceptedOutput.peek();
    return accepted?.operationId === expectedOperationId ? accepted : null;
  } finally {
    unsubscribe();
  }
}
