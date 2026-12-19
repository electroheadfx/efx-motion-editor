import { useComputed, useSignal, type ReadonlySignal, type Signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { assetUrl } from '../../../lib/ipc';
import { isDecalConversionProgress, type DecalConversionProgress } from '../../../lib/decalConversion';
import { sortImagesByOriginalFilename } from '../../../efx-paint/utils/naturalFilenameSort';
import type { MceImageRef, MceLibraryImageRef } from '../../../types/project';
import type { PhysicPaintAudioAssetRef, PhysicPaintImageLibraryResult } from '../../../types/physicPaint';
import { AUDIO_EMPTY_BODY } from './PhysicsPaintAudioModalView';

/**
 * 49-04 (Task 2): the scoped full-area asset picker (S2) that the Bg row's
 * Import control opens (S1 lands in 49-05). The Studio realm's imageStore is
 * empty (Pitfall 2), so the picker populates its grid from the main webview via
 * the image-library request/result bridge pair (Task 1) and imports new images
 * through the native dialog (capability `dialog:allow-open`, Task 1).
 *
 * The controller is signal-driven (useSignal/useComputed only — no useState,
 * efx-preact-reactivity). The view is a presentational full-area swap of the
 * canvas region: bordered panel, top bar with the surface title and the
 * in-picker Import button, an images-only multi-select grid, and a footer with
 * Confirm/Cancel. No backdrop overlay, no Tab trap — a region swap, not a modal
 * (D-01).
 *
 * 52.5-01b (D-02/D-03): the SAME controller + view serve the audio mode
 * (`kind: 'audio'`) the Document sound modal's Import/Replace opens — filename
 * tiles (no thumbnails), SINGLE-select (D-01 singleton: one clip per document),
 * Confirm emits exactly one asset id. Audio rides the 01a requestLibrary/
 * import bridge pairs — never a second picker, never a new file-dialog path.
 */

export type BackgroundAssetPickerStatus =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'converting'; percent: number }
  | { kind: 'error'; message: string };

export type BackgroundAssetPickerKind = 'image' | 'audio' | 'reference';

/**
 * 65-03 (D-16): audio and reference galleries are single-select — a second
 * pick replaces the selection and tapping the selected tile clears it.
 */
export function isSingleSelectKind(kind: BackgroundAssetPickerKind): boolean {
  return kind === 'audio' || kind === 'reference';
}

/**
 * 65-03 (D-01/PROJ-01): a Megascans decal pack is a `.json` file; the suffix
 * check is case-insensitive so `.JSON` / `.Json` route to the converter too.
 */
export function isDecalPackJsonPath(path: string): boolean {
  return path.toLowerCase().endsWith('.json');
}

export interface BackgroundAssetPickerPorts {
  /** Bridge consumer port: request { images, projectDir } from the main webview. */
  requestLibrary: () => Promise<PhysicPaintImageLibraryResult>;
  /** Existing import path: imports the dialog-selected paths into the project library. */
  importFiles: (paths: string[], projectDir: string) => Promise<void>;
  /** Native file dialog (plugin-dialog open) returning the selected image paths. */
  openDialog: () => Promise<string[] | null>;
  /** 49-02 natural original-filename ordering for Confirm. */
  sortImages: (images: readonly MceImageRef[]) => MceImageRef[];
  /** Post-import library refresh: returns the full MceImageRef[] to display. */
  refreshLibrary: () => Promise<MceImageRef[]>;
  /**
   * 52.5-01b: audio-mode post-import refresh — returns the package-relative
   * audio refs (kind 'audio' instances only; the image mode never calls it).
   */
  refreshAudioLibrary?: () => Promise<PhysicPaintAudioAssetRef[]>;
  /**
   * 65-06 (D-01): reference-mode pack conversion — .json paths route here and
   * the converted decal ids feed the Diffuse auto-select (D-17). 65-15 (CR-08):
   * the registered batch id rides along to the conversion request.
   */
  importDecalPacks?: (paths: string[], batchId?: number) => Promise<{ decalIds: string[] }>;
  /**
   * 65-06 (D-15): reference-mode post-import decal-ref refresh — returns the
   * absolute-path decal library refs (the image/audio modes never call it).
   */
  refreshDecalLibrary?: () => Promise<MceLibraryImageRef[]>;
  /**
   * 65-03 (D-02): reference conversion progress subscription — receives
   * DecalConversionProgress events and returns an unsubscribe function.
   */
  subscribeConversionProgress?: (listener: (progress: DecalConversionProgress) => void) => () => void;
  /**
   * 65-03 (D-04/D-05): cancel the in-flight reference conversion for the given
   * active json paths. 65-15 (CR-08): when the run has a batch id the cancel is
   * scoped to that batch.
   */
  cancelDecalImport?: (paths: readonly string[], batchId?: number) => Promise<void>;
  /**
   * 65-14 (gap T03.4 / CR-06): register the json paths of the batch about to
   * convert before the picker enters converting, so a cancel can only land on
   * a path already registered in the Rust cancel registry. 65-15 (CR-08):
   * resolves the unique batch id stored on the run.
   */
  beginDecalConversionBatch?: (paths: readonly string[]) => Promise<number>;
  /**
   * 65-15 (CR-08): release a batch registration when a cancel lands during the
   * registration await and the picker aborts before converting.
   */
  finishDecalConversionBatch?: (batchId: number) => Promise<void>;
  /**
   * 67-UAT: remove one library item from the MAIN realm's store — `kind:
   * 'image'` for an imported image, `'decal'` for a converted decal ref.
   * Absent port (or ok false) fails closed with the status error.
   */
  removeLibraryItem?: (kind: 'image' | 'decal', id: string) => Promise<{ ok: boolean; error?: string }>;
}

interface ConversionRun {
  jsonPaths: Set<string>;
  batchId: number | null;
  cancelled: boolean;
  subscribed: boolean;
  unsubscribe: (() => void) | null;
  conversionInFlight: boolean;
}

export interface BackgroundAssetPickerController {
  open: Signal<boolean>;
  images: Signal<MceImageRef[]>;
  /** 52.5-01b: the kind 'audio' listing (empty in image mode). */
  audioAssets: Signal<PhysicPaintAudioAssetRef[]>;
  /** 65-06 (D-12/D-15): the kind 'reference' decal listing (empty otherwise). */
  decalRefs: Signal<MceLibraryImageRef[]>;
  projectDir: Signal<string>;
  selectedIds: Signal<string[]>;
  status: Signal<BackgroundAssetPickerStatus>;
  /** 65-03 (D-02): true while the reference decal conversion is running. */
  converting: ReadonlySignal<boolean>;
  importing: Signal<boolean>;
  /** 67-UAT: true while a gallery removal is in flight. */
  removing: Signal<boolean>;
  selectedCount: ReadonlySignal<number>;
  confirmDisabled: ReadonlySignal<boolean>;
  openPicker: () => Promise<void>;
  toggleSelect: (imageId: string) => void;
  /** 67-UAT: drop the selected gallery tiles (imported images / converted decal refs) and refresh. */
  removeSelected: () => Promise<void>;
  cancel: () => void;
  importImages: () => Promise<void>;
}

export function useBackgroundAssetPickerController(
  ports: BackgroundAssetPickerPorts,
  kind: BackgroundAssetPickerKind = 'image',
): BackgroundAssetPickerController {
  const open = useSignal(false);
  const images = useSignal<MceImageRef[]>([]);
  const audioAssets = useSignal<PhysicPaintAudioAssetRef[]>([]);
  const decalRefs = useSignal<MceLibraryImageRef[]>([]);
  const projectDir = useSignal('');
  const selectedIds = useSignal<string[]>([]);
  const status = useSignal<BackgroundAssetPickerStatus>({ kind: 'idle' });
  const importing = useSignal(false);
  const removing = useSignal(false);
  const selectedCount = useComputed(() => selectedIds.value.length);
  const confirmDisabled = useComputed(() => selectedIds.value.length === 0);
  const converting = useComputed(() => status.value.kind === 'converting');

  // 65-09 (CR-01): the in-flight reference conversion run lives in a hook-stable
  // ref so a Studio re-render (which re-runs the hook body) never drops the
  // handle. cancel() and importImages() share it so a cancel atomically stops
  // progress, flags the late outcome as ignored and cancels only the active
  // json paths. The import attempt token isolates a stale import's teardown
  // from a newer import started after a cancel (CR-02).
  const activeConversionRef = useRef<ConversionRun | null>(null);
  const importAttemptRef = useRef(0);

  const stopConversionSubscription = (run: ConversionRun) => {
    const unsubscribe = run.unsubscribe;
    run.unsubscribe = null;
    run.subscribed = false;
    unsubscribe?.();
  };

  const openPicker = async () => {
    open.value = true;
    // 65-03 (D-16): every open starts from a clean slate — a previous
    // selection, status or decal listing never survives a reopen.
    selectedIds.value = [];
    decalRefs.value = [];
    status.value = { kind: 'loading' };
    const result = await ports.requestLibrary();
    // Closed while the request was in flight — never populate a closed picker.
    if (!open.value) return;
    if (!result.ok) {
      decalRefs.value = [];
      status.value = { kind: 'error', message: result.error ?? 'Failed to load the project library.' };
      return;
    }
    images.value = result.images;
    // Audio listings carry their refs separately (01a result shape); image
    // mode never sees an audio row.
    audioAssets.value = kind === 'audio' ? result.audioAssets ?? [] : [];
    // 65-06 (D-15): only the reference picker lists converted decal refs.
    decalRefs.value = kind === 'reference' ? result.decalRefs ?? [] : [];
    projectDir.value = result.projectDir;
    status.value = { kind: 'idle' };
  };

  const toggleSelect = (imageId: string) => {
    const current = selectedIds.value;
    // 52.5-01b D-01 singleton: the audio gallery is SINGLE-select — a second
    // pick REPLACES the selection (one sound clip per document); it never
    // accumulates the way the image multi-select does.
    // 65-06 D-16: the reference gallery is SINGLE-select too (over images and
    // decal refs alike) — one reference source per document.
    if (isSingleSelectKind(kind)) {
      selectedIds.value = current.length === 1 && current[0] === imageId ? [] : [imageId];
      return;
    }
    selectedIds.value = current.includes(imageId)
      ? current.filter((id) => id !== imageId)
      : [...current, imageId];
  };

  const cancel = () => {
    // 65-09 (CR-01): read the run through the render-stable ref so cancel
    // reaches the active conversion even after a Studio re-render.
    // 65-03 (D-05): a cancel while converting abandons the conversion and keeps
    // the picker open at idle so the gallery stays available (never closed).
    if (status.value.kind === 'converting') {
      const run = activeConversionRef.current;
      activeConversionRef.current = null;
      if (run) {
        run.cancelled = true;
        stopConversionSubscription(run);
        // 65-09 (T-65-32): only the in-flight convert call gets a cancel
        // command — re-issuing it during the post-conversion refresh window
        // would leave a stale pending cancel in the Rust registry.
        if (run.conversionInFlight) {
          const paths = [...run.jsonPaths];
          // Fire-and-forget: a failed cancel command must never trap the picker
          // in the converting state. 65-15 (CR-08): batch-scoped when known.
          try {
            void Promise.resolve(ports.cancelDecalImport?.(paths, run.batchId ?? undefined)).catch(() => undefined);
          } catch {
            // Ignore synchronous cancel failures — the picker already settled.
          }
        }
      }
      selectedIds.value = [];
      status.value = { kind: 'idle' };
      importing.value = false;
      importAttemptRef.current += 1;
      return;
    }
    open.value = false;
    selectedIds.value = [];
    status.value = { kind: 'idle' };
    // 65-15 (WR-10): closing the picker aborts any in-flight import await.
    importing.value = false;
    importAttemptRef.current += 1;
  };

  const importImages = async () => {
    if (importing.value) return;
    importing.value = true;
    const attempt = importAttemptRef.current;
    let conversionRun: ConversionRun | null = null;
    try {
      const paths = await ports.openDialog();
      // 65-15 (WR-10): a cancel during the dialog await aborts before any
      // registration or import side effect.
      if (!open.value || importAttemptRef.current !== attempt) return;
      if (paths && paths.length > 0) {
        const dir = projectDir.value;
        if (!dir) {
          status.value = { kind: 'error', message: 'No project directory is open.' };
          return;
        }
        if (kind === 'reference') {
          // 65-06 (D-01/D-12/D-14/D-17): reference mode splits the dialog
          // selection — .json decal packs convert through importDecalPacks,
          // the rest stay on the image import path; then refresh both listings
          // and auto-select the first converted Diffuse.
          const jsonPaths = paths.filter((path) => isDecalPackJsonPath(path));
          const imagePaths = paths.filter((path) => !isDecalPackJsonPath(path));
          let decalIds: string[] = [];
          if (jsonPaths.length > 0) {
            const importDecalPacks = ports.importDecalPacks;
            if (!importDecalPacks) {
              status.value = { kind: 'error', message: 'Decal import is unavailable' };
              return;
            }
            // 65-14 (gap T03.4 / CR-06): register the batch of json paths in the
            // Rust cancel registry before the picker enters converting, so a
            // cancel can only land on paths of the current batch. A rejected
            // registration falls into the outer catch and shows the error.
            // 65-15 (WR-10): a cancel during the registration await releases
            // the late batch id and aborts before creating the run.
            const batchId = await ports.beginDecalConversionBatch?.(jsonPaths);
            if (!open.value || importAttemptRef.current !== attempt) {
              if (batchId !== undefined) {
                await ports.finishDecalConversionBatch?.(batchId);
              }
              return;
            }
            // 65-03 (D-02/D-04/D-05): the conversion shows inline progress
            // driven only by valid payloads for the active json paths in
            // non-decreasing order; a cancel flags the run so its late
            // resolution/rejection never refreshes, selects or errors.
            const run: ConversionRun = {
              jsonPaths: new Set(jsonPaths),
              batchId: batchId ?? null,
              cancelled: false,
              subscribed: true,
              unsubscribe: null,
              conversionInFlight: true,
            };
            conversionRun = run;
            activeConversionRef.current = run;
            status.value = { kind: 'converting', percent: 0 };
            if (ports.subscribeConversionProgress) {
              run.unsubscribe = ports.subscribeConversionProgress((progress) => {
                if (!run.subscribed || run.cancelled) return;
                if (status.value.kind !== 'converting') return;
                if (!isDecalConversionProgress(progress)) return;
                if (!run.jsonPaths.has(progress.jsonPath)) return;
                if (progress.percent < status.value.percent) return;
                status.value = { kind: 'converting', percent: progress.percent };
              });
            }
            try {
              const converted = await importDecalPacks(jsonPaths, batchId);
              decalIds = converted.decalIds;
            } catch (error) {
              if (!run.cancelled) {
                status.value = { kind: 'error', message: String(error) };
              }
              return;
            } finally {
              run.conversionInFlight = false;
              stopConversionSubscription(run);
            }
            if (run.cancelled) return;
          }
          if (imagePaths.length > 0) {
            await ports.importFiles(imagePaths, dir);
            if (conversionRun?.cancelled) return;
          }
          const nextImages = await ports.refreshLibrary();
          if (conversionRun?.cancelled) return;
          images.value = nextImages;
          const nextDecalRefs = (await ports.refreshDecalLibrary?.()) ?? [];
          if (conversionRun?.cancelled) return;
          decalRefs.value = nextDecalRefs;
          if (decalIds.length > 0) {
            selectedIds.value = [decalIds[0]];
          }
          status.value = { kind: 'idle' };
          return;
        }
        await ports.importFiles(paths, dir);
        // Refresh the library so newly imported images appear without closing
        // the picker; prior selection is preserved (error state keeps it too).
        if (kind === 'audio') {
          audioAssets.value = await ports.refreshAudioLibrary?.() ?? [];
        } else {
          images.value = await ports.refreshLibrary();
        }
        status.value = { kind: 'idle' };
      }
    } catch (error) {
      if (importAttemptRef.current === attempt && !conversionRun?.cancelled) {
        status.value = { kind: 'error', message: String(error) };
      }
    } finally {
      if (conversionRun) {
        stopConversionSubscription(conversionRun);
        if (activeConversionRef.current === conversionRun) {
          activeConversionRef.current = null;
        }
      }
      if (importAttemptRef.current === attempt) {
        importing.value = false;
      }
    }
  };

  // 67-UAT: the gallery Remove button — drop the selected tiles from the MAIN
  // realm's library (imported images / converted decal sets), then refresh the
  // listings so the grid (and the Studio realm's stores) reflect the removal.
  // Audio removal is out of scope (the audio picker never offers the button).
  const removeSelected = async () => {
    if (kind === 'audio' || removing.value || importing.value) return;
    if (status.value.kind === 'converting') return;
    const selected = selectedIds.value;
    if (selected.length === 0) return;
    const remove = ports.removeLibraryItem;
    if (!remove) {
      status.value = { kind: 'error', message: 'Remove is unavailable' };
      return;
    }
    removing.value = true;
    let failure: string | null = null;
    let removedAny = false;
    try {
      const imageIds = new Set(images.value.map((image) => image.id));
      const decalIds = new Set(decalRefs.value.map((ref) => ref.id));
      for (const id of selected) {
        const itemKind: 'image' | 'decal' | null = decalIds.has(id) ? 'decal' : imageIds.has(id) ? 'image' : null;
        if (itemKind === null) continue;
        try {
          const result = await remove(itemKind, id);
          if (!result.ok) {
            failure = result.error ?? 'Remove failed';
            break;
          }
          removedAny = true;
        } catch (error) {
          failure = String(error);
          break;
        }
      }
      if (removedAny) {
        selectedIds.value = [];
        try {
          images.value = await ports.refreshLibrary();
          if (kind === 'reference') {
            const nextDecalRefs = (await ports.refreshDecalLibrary?.()) ?? decalRefs.value;
            decalRefs.value = nextDecalRefs;
          }
        } catch (error) {
          failure = failure ?? String(error);
        }
      }
      status.value = failure !== null ? { kind: 'error', message: failure } : { kind: 'idle' };
    } finally {
      removing.value = false;
    }
  };

  return {
    open,
    images,
    audioAssets,
    decalRefs,
    projectDir,
    selectedIds,
    status,
    converting,
    importing,
    removing,
    selectedCount,
    confirmDisabled,
    openPicker,
    toggleSelect,
    removeSelected,
    cancel,
    importImages,
  };
}

/**
 * D-02 confirm ordering: the confirmed selection is emitted ordered by
 * `sortImagesByOriginalFilename` — click order and asset UUID never influence
 * the emitted reference order (zero-one-many: one image → single-frame-cycle
 * source; many → full natural-sorted cycle).
 */
export function buildConfirmedImageIds(
  images: readonly MceImageRef[],
  selectedIds: readonly string[],
  sortImages: (images: readonly MceImageRef[]) => MceImageRef[],
): string[] {
  const selected = images.filter((image) => selectedIds.includes(image.id));
  return sortImages(selected).map((image) => image.id);
}

/**
 * 52.5-01b (D-01 singleton): the audio Confirm emit — natural-filename ordered
 * like the image path, and with the controller's single-select it always
 * carries EXACTLY one asset id (one sound clip per document).
 */
export function buildConfirmedAudioIds(
  audioAssets: readonly PhysicPaintAudioAssetRef[],
  selectedIds: readonly string[],
): string[] {
  const selected = audioAssets.filter((asset) => selectedIds.includes(asset.id));
  return [...selected]
    .sort((left, right) => left.name.localeCompare(right.name, undefined, { numeric: true, sensitivity: 'base' }))
    .map((asset) => asset.id);
}

/**
 * 65-06 (D-16): the reference-picker Confirm emit — at most ONE id, the first
 * selected id that is actually present in the listed images or decal refs
 * (stale ids emit nothing). The reference source stays single-select.
 */
export function buildConfirmedReferenceIds(
  images: readonly MceImageRef[],
  decalRefs: readonly MceLibraryImageRef[],
  selectedIds: readonly string[],
): string[] {
  const known = new Set<string>([
    ...images.map((image) => image.id),
    ...decalRefs.map((ref) => ref.id),
  ]);
  for (const id of selectedIds) {
    if (known.has(id)) return [id];
  }
  return [];
}

export interface BackgroundGalleryEntry {
  id: string;
  name: string;
  thumbnailUrl: string | null;
}

/**
 * 65-03 (D-12/D-14): the gallery listing shape consumed by the tiles. Image
 * entries come first (projectDir thumbnail join); for kind 'reference' one
 * Diffuse tile per converted decal ref follows, its thumbnail built from the
 * absolute thumbnail_path through assetUrl. Only the validated refs list
 * supplies decal entries — companion maps never appear. Image/audio rows are
 * preserved (audio tiles stay filename-only in the view).
 */
export function buildGalleryEntries(
  kind: BackgroundAssetPickerKind,
  images: readonly MceImageRef[],
  projectDir: string,
  decalRefs: readonly MceLibraryImageRef[],
): BackgroundGalleryEntry[] {
  const imageEntries = images.map((image) => ({
    id: image.id,
    name: image.original_filename,
    thumbnailUrl: assetUrl(`${projectDir}/${image.thumbnail_relative_path}`),
  }));
  if (kind !== 'reference') return imageEntries;
  return [
    ...imageEntries,
    ...decalRefs.map((ref) => ({
      id: ref.id,
      name: ref.original_filename,
      thumbnailUrl: assetUrl(ref.thumbnail_path),
    })),
  ];
}

export interface BackgroundAssetPickerViewProps {
  open: boolean;
  images: MceImageRef[];
  projectDir: string;
  selectedIds: string[];
  status: BackgroundAssetPickerStatus;
  importing: boolean;
  onToggleSelect: (imageId: string) => void;
  onConfirm: (sortedIds: string[]) => void;
  onCancel: () => void;
  onImport: () => void;
  /** 67-UAT: drop the selected gallery tiles (imported images / converted decal refs). */
  onRemove?: () => void;
  /** 67-UAT: true while a removal is in flight — the Remove button stays disabled. */
  removing?: boolean;
  /** 50-03 (S2): the picker's title + aria-label. Defaults to the Bg copy
   *  ("Import background images"); the reference picker passes
   *  "Import reference images" (D-01 region swap reuse). */
  title?: string;
  /** 52.5-01b (D-02/D-03): gallery mode — 'image' (default) lists thumbnails,
   *  'audio' lists filename tiles and single-selects (D-01 singleton);
   *  65-06 adds 'reference' (image rows + one Diffuse tile per decal ref,
   *  single-select). */
  kind?: 'image' | 'audio' | 'reference';
  /** kind 'audio' listing (absent in image mode). */
  audioAssets?: PhysicPaintAudioAssetRef[];
  /** 65-06 (D-12/D-14): kind 'reference' decal listing (one Diffuse tile per
   *  converted decal pack, thumbnail from the absolute thumbnail_path). */
  decalRefs?: MceLibraryImageRef[];
}

/**
 * S2 full-area swap: a bordered panel filling the canvas region with a top bar
 * (`Import background images` title + Import button), an images-only
 * multi-select grid, and a footer with named Confirm/Cancel buttons.
 * `role="region"` with `aria-label="Import background images"`; focus moves to
 * Confirm on open and Confirm/Cancel restore focus to the opener. No backdrop
 * overlay and no Tab trap (region swap, not a modal). The engine canvas stays
 * mounted underneath — this panel is an overlay, never a replacement.
 */
export function BackgroundAssetPickerView(props: BackgroundAssetPickerViewProps) {
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (props.open) {
      returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      // UI-SPEC: opening the picker moves focus to Confirm (the completion
      // action in the footer); Cancel/Confirm restore focus to the Import
      // control that opened the picker.
      confirmButtonRef.current?.focus();
    } else if (returnFocusRef.current) {
      returnFocusRef.current.focus();
      returnFocusRef.current = null;
    }
  }, [props.open]);

  if (!props.open) return null;

  const handleConfirm = () => {
    if (props.kind === 'audio') {
      props.onConfirm(buildConfirmedAudioIds(props.audioAssets ?? [], props.selectedIds));
      return;
    }
    if (props.kind === 'reference') {
      props.onConfirm(buildConfirmedReferenceIds(props.images, props.decalRefs ?? [], props.selectedIds));
      return;
    }
    props.onConfirm(
      buildConfirmedImageIds(props.images, props.selectedIds, (images) =>
        sortImagesByOriginalFilename(images, (image) => image.original_filename),
      ),
    );
  };

  // Unified listing shape: image rows carry a thumbnail, audio rows are
  // filename-only tiles (no thumbnails — D-03 keeps the gallery ONE surface);
  // reference rows list image entries first then one Diffuse tile per decal
  // ref, its thumbnail built from the absolute thumbnail_path (D-12/D-14).
  const entries: BackgroundGalleryEntry[] = props.kind === 'audio'
    ? (props.audioAssets ?? []).map((asset) => ({ id: asset.id, name: asset.name, thumbnailUrl: null }))
    : buildGalleryEntries(props.kind ?? 'image', props.images, props.projectDir, props.decalRefs ?? []);

  const empty = entries.length === 0;
  const error = props.status.kind === 'error' ? props.status.message : null;
  const title = props.title ?? 'Import background images';

  return (
    <div class="physics-paint-background-picker" role="region" aria-label={title}>
      <div class="physics-paint-background-picker-topbar">
        <span class="physics-paint-background-picker-title">{title}</span>
        <div class="physics-paint-background-picker-actions">
          <button
            type="button"
            class="physics-paint-background-picker-import"
            disabled={props.importing}
            onClick={props.onImport}
          >
            Import
          </button>
        </div>
      </div>

      <div class="physics-paint-background-picker-body">
        {props.status.kind === 'converting' ? (
          // 65-03 (D-02): inline conversion progress — the picker and its grid
          // stay visible while the reference decal pack converts.
          <div
            class="physics-paint-background-picker-progress"
            role="progressbar"
            aria-label="Decal conversion progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={props.status.percent}
          >
            <div class="physics-paint-background-picker-progress-track">
              <div
                class="physics-paint-background-picker-progress-fill"
                style={{ width: `${props.status.percent}%` }}
              />
            </div>
            <span class="physics-paint-background-picker-progress-text">
              {`Converting decal pack… ${props.status.percent}%`}
            </span>
          </div>
        ) : null}
        {error ? (
          <div class="physics-paint-background-picker-status" role="alert">
            {error}
          </div>
        ) : null}
        {empty ? (
          <div class="physics-paint-background-picker-empty">
            {/* Audio mode: the contracted modal body copy (verbatim reuse — no
                drag-and-drop path exists for audio, so the image drag copy
                never shows here). */}
            <span>{props.kind === 'audio' ? AUDIO_EMPTY_BODY : 'Drag & drop images here or use Import button'}</span>
          </div>
        ) : (
          <div class="physics-paint-background-picker-grid">
            {entries.map((entry) => {
              const selected = props.selectedIds.includes(entry.id);
              return (
                <div
                  key={entry.id}
                  class={`physics-paint-background-picker-tile${selected ? ' selected' : ''}`}
                  title={entry.name}
                  aria-pressed={selected}
                  onClick={() => props.onToggleSelect(entry.id)}
                >
                  {props.kind === 'audio' ? (
                    // Filename-only audio tile — no thumbnail, no image decode.
                    <span class="physics-paint-background-picker-tile-wave" aria-hidden="true" />
                  ) : entry.thumbnailUrl ? (
                    <img
                      src={entry.thumbnailUrl}
                      alt={entry.name}
                      loading="lazy"
                      draggable={false}
                    />
                  ) : null}
                  <span class="physics-paint-background-picker-tile-name">{entry.name}</span>
                  {selected ? (
                    <span class="physics-paint-background-picker-tile-check" aria-hidden="true">
                      &#10003;
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div class="physics-paint-background-picker-footer">
        <div class="physics-paint-background-picker-actions">
          {props.kind !== 'audio' && props.onRemove ? (
            <button
              type="button"
              class="physics-paint-background-picker-remove"
              disabled={props.selectedIds.length === 0 || props.importing || props.removing === true}
              title={props.selectedIds.length === 0 ? 'Select an item to remove' : 'Remove the selected item from the library'}
              onClick={props.onRemove}
            >
              Remove
            </button>
          ) : null}
          <button
            type="button"
            ref={confirmButtonRef}
            class="physics-paint-background-picker-confirm"
            disabled={props.selectedIds.length === 0}
            onClick={handleConfirm}
          >
            Confirm
          </button>
          <button type="button" onClick={props.onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
