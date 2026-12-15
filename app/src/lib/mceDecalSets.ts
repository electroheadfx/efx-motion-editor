import type {MceDecalMapEntry, MceDecalMaps, MceDecalSet} from '../types/project';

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
 * Mirrors `mceAudioSourcePath.ts`: records only, raw bytes returned verbatim,
 * nothing rewritten.
 */

const DECAL_SETS_LABEL = 'decal_sets[]';

const DECAL_SET_KEYS = [
  'id', 'name', 'folder_path', 'maps', 'thumbnail_path', 'width', 'height',
] as const;
const DECAL_MAP_KEYS = ['diffuse', 'specular', 'gloss', 'ao', 'normal', 'height'] as const;
const DECAL_MAP_ENTRY_KEYS = ['path', 'color_space'] as const;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function hasOwn(record: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

/** Reject any unknown key first, then any missing key — exact key set only. */
function expectExactKeys(
  record: Record<string, unknown>,
  keys: readonly string[],
  label: string,
): void {
  for (const key of Object.keys(record)) {
    if (!keys.includes(key)) {
      throw new Error(`${label}: unknown key '${key}'.`);
    }
  }
  for (const key of keys) {
    if (!hasOwn(record, key)) {
      throw new Error(`${label}: missing key '${key}'.`);
    }
  }
}

function readNonEmptyString(value: unknown, key: string, label: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${label}: ${key} must be a non-empty string.`);
  }
  return value;
}

function readAbsolutePath(value: unknown, key: string, label: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`${label}: ${key} must be a non-empty absolute path string.`);
  }
  if (!value.startsWith('/')) {
    throw new Error(`${label}: ${key} must be an absolute path; got '${value}'.`);
  }
  return value;
}

function readPositiveInteger(value: unknown, key: string, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new Error(`${label}: ${key} must be a positive integer.`);
  }
  return value;
}

function readMceDecalMapEntry(value: unknown, label: string): MceDecalMapEntry {
  if (!isPlainRecord(value)) {
    throw new Error(`${label}: expected a record.`);
  }
  expectExactKeys(value, DECAL_MAP_ENTRY_KEYS, label);
  return {
    path: readAbsolutePath(value.path, 'path', label),
    color_space: readNonEmptyString(value.color_space, 'color_space', label),
  };
}

function readMceDecalMaps(value: unknown, label: string): MceDecalMaps {
  if (!isPlainRecord(value)) {
    throw new Error(`${label}: maps must be a record.`);
  }
  const mapsLabel = `${label}.maps`;
  expectExactKeys(value, DECAL_MAP_KEYS, mapsLabel);
  return {
    diffuse: readMceDecalMapEntry(value.diffuse, `${mapsLabel}.diffuse`),
    specular: readMceDecalMapEntry(value.specular, `${mapsLabel}.specular`),
    gloss: readMceDecalMapEntry(value.gloss, `${mapsLabel}.gloss`),
    ao: readMceDecalMapEntry(value.ao, `${mapsLabel}.ao`),
    normal: readMceDecalMapEntry(value.normal, `${mapsLabel}.normal`),
    height: readMceDecalMapEntry(value.height, `${mapsLabel}.height`),
  };
}

/**
 * Read one `decal_sets[]` entry. Accepts a record with exactly the keys `id`,
 * `name`, `folder_path`, `maps`, `thumbnail_path`, `width`, `height`; returns
 * a fresh typed record carrying every path verbatim (no join, no rewrite).
 *
 * @param value - raw JSON member
 * @param label - load-door name used in error messages
 */
export function readMceDecalSet(value: unknown, label: string): MceDecalSet {
  if (!isPlainRecord(value)) {
    throw new Error(`${label}: expected a record.`);
  }
  expectExactKeys(value, DECAL_SET_KEYS, label);
  return {
    id: readNonEmptyString(value.id, 'id', label),
    name: readNonEmptyString(value.name, 'name', label),
    folder_path: readAbsolutePath(value.folder_path, 'folder_path', label),
    maps: readMceDecalMaps(value.maps, label),
    thumbnail_path: readAbsolutePath(value.thumbnail_path, 'thumbnail_path', label),
    width: readPositiveInteger(value.width, 'width', label),
    height: readPositiveInteger(value.height, 'height', label),
  };
}

/**
 * Read the manifest's `decal_sets` root member: requires an array and maps
 * every entry through `readMceDecalSet` with label `decal_sets[]`.
 */
export function readMceDecalSets(value: unknown): MceDecalSet[] {
  if (!Array.isArray(value)) {
    throw new Error(`${DECAL_SETS_LABEL}: expected an array.`);
  }
  return value.map((entry) => readMceDecalSet(entry, DECAL_SETS_LABEL));
}
