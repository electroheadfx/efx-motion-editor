import type { MceDecalSet } from '../types/project';
import { safeInvoke, type Result } from './ipc';

/** Phase 65 (D-13): outcome of the Rust `convert_decal_pack` command. */
export interface DecalConversionOutcome {
  converted: boolean;
  decal_set: MceDecalSet;
}

/**
 * Convert a Quixel Megascans pack JSON into its lossless WebP decal set
 * (D-01). The Rust command writes the converted maps into the pack folder and
 * returns the typed decal_set record (D-13).
 */
export async function convertDecalPack(
  jsonPath: string,
  existing?: MceDecalSet | null,
): Promise<Result<DecalConversionOutcome>> {
  return safeInvoke<DecalConversionOutcome>('convert_decal_pack', {
    jsonPath,
    existing: existing ?? null,
  });
}
