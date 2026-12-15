import type {MceDecalSet} from '../types/project';

/**
 * Fail-closed load-door parsers for `.mce` `decal_sets[]` (Phase 65 D-13/D-15).
 *
 * The manifest's additive `decal_sets` root key carries converted Quixel
 * Megascans decal records whose paths stay absolute and byte-equal (D-10,
 * disk-reference law). This module trusts nothing on the way in: every level
 * must be an exact-key record, every path absolute, every dimension a positive
 * integer. A malformed entry throws a named Error — never defaults, never
 * drops. Clean break: no legacy key is accepted.
 *
 * (RED stub — implemented in the GREEN step.)
 */

export function readMceDecalSet(_value: unknown, label: string): MceDecalSet {
  throw new Error(`${label}: not implemented`);
}

export function readMceDecalSets(_value: unknown): MceDecalSet[] {
  throw new Error('decal_sets[]: not implemented');
}
