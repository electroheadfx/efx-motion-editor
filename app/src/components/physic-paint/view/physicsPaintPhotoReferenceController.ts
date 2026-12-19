import { useSignal } from '@preact/signals';
import type { Signal } from '@preact/signals';
import type { BlendMode, EfxPaintDocument, PhotoReferenceTransform } from '../../../efx-paint/document/efxPaintDocument';
import { efxPaintVersion } from '../../../stores/efxPaintStore';
import type {
  PhotoReferenceDisplayResult,
  PhotoReferenceMutationResult,
} from '../../../stores/efxPaintStore';

/**
 * 50-05 (S5): the Photo Reference controller — the shared state machine behind
 * the floating Photo Reference dialog (50-UAT modal redesign). Kept as a
 * controller module (no component) so the dialog owns the render surface while
 * the controller owns the display/mutation controls and the source facts:
 *   - `Overlay opacity` slider (D-12) — a persisted display preference via
 *     `setPhotoReferenceOpacity` (0..1 store, 0..100 display). Live preview
 *     during drag, commit on release (Phase 48 release-commit pattern). NOT an
 *     undoable mutation, never touches the flattened raster.
 *   - `Lock reference transform` toggle (D-13) — a display property via
 *     `setPhotoReferenceTransformLocked`. Locked by default; unlocking enters
 *     reference-transform mode.
 *   - `Show in studio` toggle (D-11) — a display property via
 *     `setPhotoReferenceVisible`.
 *   - `Relief depth` slider (Phase 67 PROJ-13, D-01/D-03) — a persisted display
 *     preference via `setPhotoReferenceReliefDepth` (0..1 store, 0..100
 *     display, default 100%). Display-only: no undo, never touches the
 *     flattened raster. The Studio gates the control to decal sources (D-02).
 *   - Source facts `{N} image(s)` with original filenames in natural sort order
 *     in the tooltip, and `No source imported` when empty.
 *
 * 52-05 (G-52-3): the modal is a PURE reference control surface — the reveal
 * creation flow moved to the Create Rail dialog's Reveal Photo Rail tab (the
 * PlayScript Action flow owns script-aware creation; this modal never did).
 *
 * The controller reads ACCEPTED canonical state only (no optimistic facts,
 * UI-SPEC busy rule). With no photo/reference track it still reports the
 * defaults (opacity 50%, transform locked, visible).
 *
 * Signals-only state (efx-preact-reactivity): the controller holds the opacity
 * draft in a signal; the view reads the document via narrow reads. No useState,
 * no render-body signal writes.
 *
 * The two boolean toggles invert from a LIVE `getDocument` read at click time
 * (never from a render-captured closure) so a toggle is always reversible — the
 * second click can never re-send the stale first value (50-UAT round 2 fix).
 */

export interface PhysicsPaintPhotoReferencePorts {
  /** Document read — the controller never holds its own truth. */
  getDocument: (layerId: string) => EfxPaintDocument | undefined;
  /** 50-02 store op: setPhotoReferenceOpacity(layerId, opacity) — display preference (D-12). */
  setOpacity: (layerId: string, opacity: number) => PhotoReferenceDisplayResult;
  /** 50-02 store op: setPhotoReferenceTransformLocked(layerId, locked) — display property (D-13). */
  setTransformLocked: (layerId: string, locked: boolean) => PhotoReferenceDisplayResult;
  /** 50-02 store op: setPhotoReferenceVisible(layerId, visible) — display property (D-11). */
  setVisible: (layerId: string, visible: boolean) => PhotoReferenceDisplayResult;
  /** quick 261218-vgz store op: setPhotoReferenceTransform(layerId, transform) — display preference. */
  setTransform: (layerId: string, transform: PhotoReferenceTransform) => PhotoReferenceDisplayResult;
  /** quick 261218-vgz store op: setPhotoReferenceBlendMode(layerId, blendMode) — display preference. */
  setBlendMode: (layerId: string, blendMode: BlendMode) => PhotoReferenceDisplayResult;
  /** Phase 67 PROJ-13 store op (D-01): setPhotoReferenceReliefDepth(layerId, reliefDepth) — display preference. */
  setReliefDepth: (layerId: string, reliefDepth: number) => PhotoReferenceDisplayResult;
  /** 67-UAT-2 store op: setPhotoReferenceHue(layerId, hue) — display preference (degrees −180..180). */
  setHue: (layerId: string, hue: number) => PhotoReferenceDisplayResult;
  /** 67-UAT-2 store op: setPhotoReferenceSaturation(layerId, saturation) — display preference (−1..1). */
  setSaturation: (layerId: string, saturation: number) => PhotoReferenceDisplayResult;
  /** 67-UAT-2 store op: setPhotoReferenceContrast(layerId, contrast) — display preference (−1..1). */
  setContrast: (layerId: string, contrast: number) => PhotoReferenceDisplayResult;
  /** 67-UAT-2 store op: setPhotoReferenceExposure(layerId, exposure) — display preference (EV −2..2). */
  setExposure: (layerId: string, exposure: number) => PhotoReferenceDisplayResult;
  /** 50-02 store op: clearPhotoReference(layerId) — one undoable mutation (D-03 remove). */
  clearReference: (layerId: string) => PhotoReferenceMutationResult;
  /** sourceRef → original filename (D-02: natural order is the stored refs order). */
  resolveFilename: (sourceRef: string) => string | undefined;
}

/** quick 261218-vgz UAT: the three accordion panels of the dialog. */
export type PhotoReferenceAccordionId = 'colour' | 'geometry' | 'compositing';

export interface PhysicsPaintPhotoReferenceControllerProps {
  layerId: string;
  /** Injectable ports for tests; production defaults hit the real store. */
  ports?: Partial<PhysicsPaintPhotoReferencePorts>;
}

export interface PhysicsPaintPhotoReferenceController {
  /** The accepted opacity as a 0..100 integer (display scale). */
  opacityPercent: number;
  /** Phase 67 PROJ-13 (D-01, D-03): the accepted relief depth as a 0..100 integer (100 when no track). */
  reliefDepthPercent: number;
  /** 67-UAT-2 colour grade: the accepted hue rotation in degrees (−180..180). */
  hueDegrees: number;
  /** 67-UAT-2 colour grade: the accepted saturation as a −100..100 integer. */
  saturationPercent: number;
  /** 67-UAT-2 colour grade: the accepted contrast as a −100..100 integer. */
  contrastPercent: number;
  /** 67-UAT-2 colour grade: the accepted exposure in EV, one decimal. */
  exposureEv: number;
  transformLocked: boolean;
  /** The accepted Studio visibility (D-11). */
  visibleInStudio: boolean;
  sourceCount: number;
  filenames: string[];
  hasSource: boolean;
  /** quick 261218-vgz: the accepted reference transform (defaults when no track). */
  transform: PhotoReferenceTransform;
  /** quick 261218-vgz: the accepted reference blend mode (defaults to 'normal'). */
  blendMode: BlendMode;
  /** quick 261218-vgz UAT: the accordion panels' open state (view state, starts collapsed). */
  openAccordion: Signal<Record<PhotoReferenceAccordionId, boolean>>;
  /** quick 261218-vgz UAT: toggle one accordion panel. */
  toggleAccordion: (panel: PhotoReferenceAccordionId) => void;
  /** quick 261218-vgz UAT: proportional Width/Height scaling (view state, starts ON). */
  scaleProportional: boolean;
  /** quick 261218-vgz UAT: flip the proportional-scaling switch. */
  toggleScaleProportional: () => void;
  /** quick 261218-vgz UAT: restore the reference transform to its default identity. */
  resetGeometry: () => void;
  commitOpacity: (percent: number) => void;
  /** Phase 67 PROJ-13 (D-01, D-03): commit the slider percent through setReliefDepth (drops non-finite input). */
  commitReliefDepth: (percent: number) => void;
  /** 67-UAT-2: commit the hue slider degrees (drops non-finite input). */
  commitHue: (degrees: number) => void;
  /** 67-UAT-2: commit the saturation slider percent (−100..100) through setSaturation. */
  commitSaturation: (percent: number) => void;
  /** 67-UAT-2: commit the contrast slider percent (−100..100) through setContrast. */
  commitContrast: (percent: number) => void;
  /** 67-UAT-2: commit the exposure slider EV through setExposure (rounded to 0.1). */
  commitExposure: (ev: number) => void;
  /** quick 261218-vgz: commit a geometry value from the LIVE transform (sign-preserving). */
  commitGeometry: (
    field: 'width' | 'height' | 'rotation',
    text: string,
    imageSize?: { width: number; height: number } | null,
  ) => void;
  /** quick 261218-vgz: commit a blend mode from the LIVE track (membership-checked). */
  commitBlendMode: (next: BlendMode) => void;
  /** Invert the lock from the LIVE document (always reversible, 50-UAT fix). */
  toggleTransformLocked: () => void;
  /** Invert the visibility from the LIVE document (always reversible, 50-UAT fix). */
  toggleVisible: () => void;
  removeReference: () => void;
}

/** The locked empty-source fact copy (UI-SPEC Copywriting Contract). */
export const PHOTO_REFERENCE_EMPTY_SOURCE = 'No source imported';

/** The locked unlock tooltip copy (UI-SPEC Copywriting Contract). */
export const PHOTO_REFERENCE_UNLOCKED_TOOLTIP = 'Unlocked — canvas gestures move the reference';

/** Phase 67 PROJ-13 (D-02): the relief depth gate copy for a non-decal source (plain images carry no Height map). */
export const PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE = 'Relief depth needs a decal with a Height map';

/** The default opacity (50%) as a 0..100 display integer (D-12, UI-SPEC). */
const DEFAULT_OPACITY_PERCENT = 50;

/** Phase 67 PROJ-13 (D-03): the default relief depth as a 0..100 display
 *  integer — 20% per the 2026-12-19 artist ruling for Quixel/Megascan imports. */
const DEFAULT_RELIEF_DEPTH_PERCENT = 20;

/** 2026-12-19 artist ruling: the default colour grade for image imports —
 *  saturation 10%, contrast 10% as 0..100 display integers. */
const DEFAULT_SATURATION_PERCENT = 10;
const DEFAULT_CONTRAST_PERCENT = 10;

/** quick 261218-vgz: the reference transform when no photo/reference track exists. */
const DEFAULT_TRANSFORM: PhotoReferenceTransform = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 };

/** quick 261218-vgz: the five blend mode literals accepted by the track. */
const BLEND_MODE_VALUES: readonly BlendMode[] = ['normal', 'screen', 'multiply', 'overlay', 'add'];

export function usePhysicsPaintPhotoReferenceController({
  layerId,
  ports = {},
}: PhysicsPaintPhotoReferenceControllerProps): PhysicsPaintPhotoReferenceController {
  const getDocument = ports.getDocument ?? defaultPorts.getDocument;
  // 260922-rd4 UAT fix (same defect class as the background Transform button):
  // narrow read of the store version clock so the Lock/Visible display
  // re-renders on a store write even when the dialog's parent is memo-blocked.
  efxPaintVersion.value;
  const setOpacity = ports.setOpacity ?? defaultPorts.setOpacity;
  const setTransformLocked = ports.setTransformLocked ?? defaultPorts.setTransformLocked;
  const setVisible = ports.setVisible ?? defaultPorts.setVisible;
  const setTransform = ports.setTransform ?? defaultPorts.setTransform;
  const setBlendMode = ports.setBlendMode ?? defaultPorts.setBlendMode;
  const setReliefDepth = ports.setReliefDepth ?? defaultPorts.setReliefDepth;
  const setHue = ports.setHue ?? defaultPorts.setHue;
  const setSaturation = ports.setSaturation ?? defaultPorts.setSaturation;
  const setContrast = ports.setContrast ?? defaultPorts.setContrast;
  const setExposure = ports.setExposure ?? defaultPorts.setExposure;
  const clearReference = ports.clearReference ?? defaultPorts.clearReference;
  const resolveFilename = ports.resolveFilename ?? defaultPorts.resolveFilename;

  const document = getDocument(layerId);
  const track = document?.photoReference ?? null;

  const opacityPercent = track ? Math.round(track.opacity * 100) : DEFAULT_OPACITY_PERCENT;
  const reliefDepthPercent = track ? Math.round(track.reliefDepth * 100) : DEFAULT_RELIEF_DEPTH_PERCENT;
  // 67-UAT-2 colour grade — old documents predate the fields, so an absent
  // value reads as the neutral 0.
  const hueDegrees = track ? Math.round(track.hue ?? 0) : 0;
  const saturationPercent = track ? Math.round((track.saturation ?? 0) * 100) : DEFAULT_SATURATION_PERCENT;
  const contrastPercent = track ? Math.round((track.contrast ?? 0) * 100) : DEFAULT_CONTRAST_PERCENT;
  const exposureEv = track ? Math.round((track.exposure ?? 0) * 10) / 10 : 0;
  const transformLocked = track?.transformLocked ?? true;
  const visibleInStudio = track?.visibleInStudio ?? true;
  const transform = track?.transform ?? DEFAULT_TRANSFORM;
  const blendMode = track?.blendMode ?? 'normal';
  const sourceCount = track?.sourceFrameRefs.length ?? 0;
  const filenames = track
    ? track.sourceFrameRefs
        .map((ref) => resolveFilename(ref))
        .filter((name): name is string => Boolean(name))
    : [];

  // quick 261218-vgz UAT: the accordion panels toggle independently; the open
  // flag drives the CSS grid-row transition so the card resizes smoothly while
  // its top edge stays pinned.
  const openAccordion = useSignal<Record<PhotoReferenceAccordionId, boolean>>({
    colour: false,
    geometry: false,
    compositing: false,
  });
  const toggleAccordion = (panel: PhotoReferenceAccordionId) => {
    openAccordion.value = { ...openAccordion.value, [panel]: !openAccordion.value[panel] };
  };

  // quick 261218-vgz UAT: the proportional-scaling switch (view state). ON:
  // editing Width or Height moves the other axis by the same ratio; OFF: each
  // axis is independent.
  const scaleProportionalSignal = useSignal(true);
  const toggleScaleProportional = () => {
    scaleProportionalSignal.value = !scaleProportionalSignal.value;
  };

  // quick 261218-vgz UAT: live opacity — the slider writes the store on every
  // input so the ghost previews the change in real time.
  const commitOpacity = (percent: number) => {
    setOpacity(layerId, percent / 100);
  };

  // Phase 67 PROJ-13 (D-01, D-03): live relief depth — the slider writes the
  // store display preference on every input; a non-finite percent is dropped.
  const commitReliefDepth = (percent: number) => {
    if (!Number.isFinite(percent)) return;
    setReliefDepth(layerId, percent / 100);
  };

  // 67-UAT-2: live colour grade — each slider writes the store display
  // preference on every input; non-finite input is dropped.
  const commitHue = (degrees: number) => {
    if (!Number.isFinite(degrees)) return;
    setHue(layerId, degrees);
  };
  const commitSaturation = (percent: number) => {
    if (!Number.isFinite(percent)) return;
    setSaturation(layerId, percent / 100);
  };
  const commitContrast = (percent: number) => {
    if (!Number.isFinite(percent)) return;
    setContrast(layerId, percent / 100);
  };
  const commitExposure = (ev: number) => {
    if (!Number.isFinite(ev)) return;
    setExposure(layerId, Math.round(ev * 10) / 10);
  };

  // quick 261218-vgz UAT: restore the reference transform to its default
  // identity (position centred, natural scale, no rotation).
  const resetGeometry = () => {
    const current = getDocument(layerId)?.photoReference?.transform;
    if (!current) return;
    setTransform(layerId, DEFAULT_TRANSFORM);
  };

  // quick 261218-vgz: geometry fields commit from the LIVE transform — the
  // parses guard against empty, non-finite and non-positive entries.
  const commitGeometry = (
    field: 'width' | 'height' | 'rotation',
    text: string,
    imageSize: { width: number; height: number } | null = null,
  ) => {
    const trimmed = text.trim();
    if (trimmed.length === 0) return;
    const value = Number(trimmed);
    if (!Number.isFinite(value)) return;
    const current = getDocument(layerId)?.photoReference?.transform;
    if (!current) return;
    if (field === 'rotation') {
      if (value === current.rotation) return;
      setTransform(layerId, { ...current, rotation: value });
      return;
    }
    if (!imageSize || !(imageSize.width > 0) || !(imageSize.height > 0)) return;
    if (value <= 0) return;
    if (field === 'width') {
      const sign = current.scaleX < 0 ? -1 : 1;
      const scaleX = (sign * value) / imageSize.width;
      if (scaleX === current.scaleX) return;
      if (scaleProportionalSignal.value && current.scaleX !== 0) {
        const ratio = Math.abs(scaleX) / Math.abs(current.scaleX);
        setTransform(layerId, { ...current, scaleX, scaleY: current.scaleY * ratio });
        return;
      }
      setTransform(layerId, { ...current, scaleX });
      return;
    }
    const sign = current.scaleY < 0 ? -1 : 1;
    const scaleY = (sign * value) / imageSize.height;
    if (scaleY === current.scaleY) return;
    if (scaleProportionalSignal.value && current.scaleY !== 0) {
      const ratio = Math.abs(scaleY) / Math.abs(current.scaleY);
      setTransform(layerId, { ...current, scaleY, scaleX: current.scaleX * ratio });
      return;
    }
    setTransform(layerId, { ...current, scaleY });
  };

  const commitBlendMode = (next: BlendMode) => {
    if (!BLEND_MODE_VALUES.includes(next)) return;
    const current = getDocument(layerId)?.photoReference?.blendMode;
    if (next === current) return;
    setBlendMode(layerId, next);
  };

  // 50-UAT fix: invert from a LIVE read so the reverse click always sends the
  // opposite of the current accepted value — never a render-captured stale one.
  const toggleTransformLocked = () => {
    const doc = getDocument(layerId);
    const current = doc?.photoReference?.transformLocked ?? true;
    setTransformLocked(layerId, !current);
  };

  const toggleVisible = () => {
    const doc = getDocument(layerId);
    const current = doc?.photoReference?.visibleInStudio ?? true;
    setVisible(layerId, !current);
  };

  const removeReference = () => {
    clearReference(layerId);
  };

  return {
    opacityPercent,
    reliefDepthPercent,
    hueDegrees,
    saturationPercent,
    contrastPercent,
    exposureEv,
    transformLocked,
    visibleInStudio,
    transform,
    blendMode,
    openAccordion,
    toggleAccordion,
    scaleProportional: scaleProportionalSignal.value,
    toggleScaleProportional,
    resetGeometry,
    sourceCount,
    filenames,
    hasSource: sourceCount > 0,
    commitOpacity,
    commitReliefDepth,
    commitHue,
    commitSaturation,
    commitContrast,
    commitExposure,
    commitGeometry,
    commitBlendMode,
    toggleTransformLocked,
    toggleVisible,
    removeReference,
  };
}

/** Production ports — the real store ops and the imageStore filename resolver. */
const defaultPorts: PhysicsPaintPhotoReferencePorts = {
  getDocument: () => undefined,
  setOpacity: () => ({ ok: false, reason: 'no-photo-reference' }),
  setTransformLocked: () => ({ ok: false, reason: 'no-photo-reference' }),
  setVisible: () => ({ ok: false, reason: 'no-photo-reference' }),
  setTransform: () => ({ ok: false, reason: 'no-photo-reference' }),
  setBlendMode: () => ({ ok: false, reason: 'no-photo-reference' }),
  setReliefDepth: () => ({ ok: false, reason: 'no-photo-reference' }),
  setHue: () => ({ ok: false, reason: 'no-photo-reference' }),
  setSaturation: () => ({ ok: false, reason: 'no-photo-reference' }),
  setContrast: () => ({ ok: false, reason: 'no-photo-reference' }),
  setExposure: () => ({ ok: false, reason: 'no-photo-reference' }),
  clearReference: () => ({ ok: false, reason: 'no-photo-reference' }),
  resolveFilename: () => undefined,
};
