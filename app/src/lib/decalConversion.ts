import type { MceDecalSet } from '../types/project';
import { safeInvoke, type Result } from './ipc';

/** Phase 65 (D-02): progress event emitted by the Rust conversion command. */
export const DECAL_CONVERSION_PROGRESS_EVENT = 'decal-conversion-progress';

/** Phase 65 (CR-02): cancelled error literal shared with the Rust service. */
export const DECAL_CONVERSION_CANCELLED_ERROR = 'decal conversion cancelled';

/** Phase 65 (D-13): outcome of the Rust `convert_decal_pack` command. */
export interface DecalConversionOutcome {
  converted: boolean;
  decal_set: MceDecalSet;
}

/** Phase 65 (D-02): progress payload keyed by the pack JSON path. */
export interface DecalConversionProgress {
  jsonPath: string;
  percent: number;
}

/**
 * Total guard for the progress payload (T-65-08): a plain record with exactly
 * the keys `jsonPath` and `percent`, a non-empty string path, and an integer
 * percent in 0..100 inclusive.
 */
export function isDecalConversionProgress(value: unknown): value is DecalConversionProgress {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length !== 2 || !keys.includes('jsonPath') || !keys.includes('percent')) {
    return false;
  }
  return (
    typeof record.jsonPath === 'string'
    && record.jsonPath.length > 0
    && typeof record.percent === 'number'
    && Number.isInteger(record.percent)
    && record.percent >= 0
    && record.percent <= 100
  );
}

/**
 * Convert a Quixel Megascans pack JSON into its lossy WebP (q80) decal set
 * (D-01). The Rust command writes the converted maps into the pack folder and
 * returns the typed decal_set record (D-13).
 */
export async function convertDecalPack(
  jsonPath: string,
  existing?: MceDecalSet | null,
  batchId?: number | null,
): Promise<Result<DecalConversionOutcome>> {
  return safeInvoke<DecalConversionOutcome>('convert_decal_pack', {
    jsonPath,
    existing: existing ?? null,
    batchId: batchId ?? null,
  });
}

/**
 * 67-UAT: undo a pack conversion on disk — move the Quixel originals back out
 * of `original_quixel_files`, remove that folder and delete the seven
 * converted .webp outputs — so the same pack JSON can be imported again.
 */
export async function removeDecalSetFiles(
  folderPath: string,
  outputPaths: readonly string[],
): Promise<Result<void>> {
  return safeInvoke<void>('remove_decal_set', {
    folderPath,
    outputPaths: [...outputPaths],
  });
}

/**
 * Subscribe to `decal-conversion-progress` events (D-02). Invalid payloads
 * are dropped by the total guard; the returned disposer calls unlisten once.
 */
export function subscribeDecalConversionProgress(
  listener: (payload: DecalConversionProgress) => void,
): () => void {
  let disposed = false;
  let unlisten: (() => void) | null = null;

  void import('@tauri-apps/api/event')
    .then(async (eventApi) => {
      const dispose = await eventApi.listen(DECAL_CONVERSION_PROGRESS_EVENT, (event) => {
        if (!isDecalConversionProgress(event.payload)) return;
        listener(event.payload);
      });
      if (disposed) {
        dispose();
        return;
      }
      unlisten = dispose;
    })
    .catch(() => undefined);

  return () => {
    if (disposed) return;
    disposed = true;
    const dispose = unlisten;
    unlisten = null;
    dispose?.();
  };
}

/** Request cancellation of an in-flight conversion for this JSON path (D-02). */
export async function cancelDecalConversion(jsonPath: string): Promise<Result<void>> {
  return safeInvoke<void>('cancel_decal_conversion', { jsonPath });
}

/** Clear pending cancels recorded for paths of a finished batch (CR-02). */
export async function clearDecalConversionCancels(
  paths: readonly string[],
): Promise<Result<void>> {
  return safeInvoke<void>('clear_decal_conversion_cancels', { paths: [...paths] });
}

/** Register the paths of a batch about to be converted (CR-06, CR-08: returns the batch id). */
export async function registerDecalConversionBatch(
  paths: readonly string[],
): Promise<Result<number>> {
  return safeInvoke<number>('register_decal_conversion_batch', { paths: [...paths] });
}

/** Request cancellation of an in-flight conversion scoped to a batch (CR-08). */
export async function cancelDecalConversionInBatch(
  jsonPath: string,
  batchId: number,
): Promise<Result<void>> {
  return safeInvoke<void>('cancel_decal_conversion_in_batch', { jsonPath, batchId });
}

/** Release a finished batch registration and its pending cancels (CR-08). */
export async function finishDecalConversionBatch(batchId: number): Promise<Result<void>> {
  return safeInvoke<void>('finish_decal_conversion_batch', { batchId });
}

/** Resolve the normalized pack folder of a decal JSON through Rust (WR-13). */
export async function resolveDecalPackFolder(jsonPath: string): Promise<Result<string>> {
  return safeInvoke<string>('resolve_decal_pack_folder', { jsonPath });
}
