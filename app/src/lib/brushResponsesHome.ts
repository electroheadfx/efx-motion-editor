/**
 * brushResponsesHome — the MAIN realm's bridge between the Rust home catalog
 * (design law 11) and the renderer store (quick 261202-m70).
 *
 *   · `loadBrushResponses()`        — boot scan; the catalog is the machine
 *                                     truth, so the first paint mirrors it.
 *   · `mergeProjectBrushResponses()` — re-open import (design law 12): rows a
 *                                     manifest carries come home, deduplicated
 *                                     and never overwriting an existing row.
 *
 * Both functions are replace-only and never reject: a transport or native
 * failure degrades to an empty scan / a zero-import verdict, exactly like the
 * best-effort cache leg it replaces.
 */

import type { PhysicPaintSavedBrushResponse } from '../types/physicPaint';
import { ipcBrushResponsesMerge, ipcBrushResponsesScan } from './ipc';
import { replaceSavedBrushResponses } from '../stores/aquarelleBrushResponses';

/**
 * One boot scan of the machine catalog. Never rejects: a hostile catalog
 * scans empty on the Rust side, and a transport failure keeps the store
 * unchanged (it started empty at boot).
 */
export async function loadBrushResponses(): Promise<void> {
  try {
    const entries = await ipcBrushResponsesScan();
    replaceSavedBrushResponses(entries);
  } catch (error) {
    console.warn('[brushResponsesHome] Brush response scan failed — the store is unchanged', error);
  }
}

/**
 * Merge one manifest's rows into the machine catalog (design law 12). Rust
 * ignores incoming ids, mints fresh ones, skips invalid rows individually and
 * resolves same-tool name collisions with `(imported)` suffixes; only a
 * positive import rewrites the catalog. Answers how many rows were imported
 * (0 on any failure) so the caller can decide whether the project is dirty.
 */
export async function mergeProjectBrushResponses(
  entries: readonly PhysicPaintSavedBrushResponse[],
): Promise<number> {
  if (entries.length === 0) return 0;
  try {
    const result = await ipcBrushResponsesMerge([...entries]);
    if (!result.ok) {
      console.warn('[brushResponsesHome] Brush response merge failed', result.error);
      return 0;
    }
    replaceSavedBrushResponses(result.data.entries);
    return result.data.imported;
  } catch (error) {
    console.warn('[brushResponsesHome] Brush response merge failed', error);
    return 0;
  }
}
