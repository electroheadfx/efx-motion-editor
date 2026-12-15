import {describe, it, expect} from 'vitest';
import {readMceDecalSet, readMceDecalSets} from './mceDecalSets';
import type {MceDecalSet} from '../types/project';

/**
 * Phase 65 D-13/D-15: the `decal_sets[]` reader fails closed on every malformed
 * shape and names the label plus the offending key or path in every error.
 */

const LABEL = 'decal_sets[]';
const SET_KEYS = ['id', 'name', 'folder_path', 'maps', 'thumbnail_path', 'width', 'height'] as const;
const MAP_KEYS = ['diffuse', 'specular', 'gloss', 'ao', 'normal', 'height'] as const;
const ENTRY_KEYS = ['path', 'color_space'] as const;

const FOLDER = '/Users/test/Decals/xflqebws_4k';

function validMaps() {
  return {
    diffuse: {path: `${FOLDER}/xflqebws_4K_Diffuse.webp`, color_space: 'sRGB'},
    specular: {path: `${FOLDER}/xflqebws_4K_Specular.webp`, color_space: 'sRGB'},
    gloss: {path: `${FOLDER}/xflqebws_4K_Gloss.webp`, color_space: 'Linear'},
    ao: {path: `${FOLDER}/xflqebws_4K_AO.webp`, color_space: 'Linear'},
    normal: {path: `${FOLDER}/xflqebws_4K_Normal.webp`, color_space: 'Linear'},
    height: {path: `${FOLDER}/xflqebws_4K_Height.webp`, color_space: 'Linear'},
  };
}

function validSet(): MceDecalSet {
  return {
    id: 'xflqebws',
    name: 'Concrete Damage',
    folder_path: FOLDER,
    maps: validMaps(),
    thumbnail_path: `${FOLDER}/xflqebws_4K_Diffuse_thumb.webp`,
    width: 4096,
    height: 4096,
  };
}

/** Run `fn`, returning the thrown Error's message; fail if it did not throw. */
function thrownMessage(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error('expected the reader to throw, but it returned a value');
}

/** Assert readMceDecalSet rejects `record` with the label and every token. */
function expectReaderRejects(record: unknown, ...tokens: string[]): void {
  const message = thrownMessage(() => readMceDecalSet(record, LABEL));
  expect(message).toContain(LABEL);
  for (const token of tokens) {
    expect(message).toContain(token);
  }
}

describe('readMceDecalSet (Phase 65 D-13/D-15 fail-closed reader)', () => {
  it('accepts a valid decal set and returns every record verbatim', () => {
    const input = validSet();
    const read = readMceDecalSet(input, LABEL);
    expect(read).toEqual(input);
    expect(read.folder_path).toBe(FOLDER);
    expect(read.thumbnail_path).toBe(`${FOLDER}/xflqebws_4K_Diffuse_thumb.webp`);
    expect(MAP_KEYS.map((key) => read.maps[key].path)).toEqual([
      `${FOLDER}/xflqebws_4K_Diffuse.webp`,
      `${FOLDER}/xflqebws_4K_Specular.webp`,
      `${FOLDER}/xflqebws_4K_Gloss.webp`,
      `${FOLDER}/xflqebws_4K_AO.webp`,
      `${FOLDER}/xflqebws_4K_Normal.webp`,
      `${FOLDER}/xflqebws_4K_Height.webp`,
    ]);
    // colorSpace stays exactly as each JSON row declared it (D-08, never baked).
    expect(read.maps.diffuse.color_space).toBe('sRGB');
    expect(read.maps.normal.color_space).toBe('Linear');
  });

  it('names the caller-supplied label in every error', () => {
    const message = thrownMessage(() =>
      readMceDecalSet({...validSet(), folder_path: 'Decals/xflqebws_4k'}, 'decal_sets[3]'),
    );
    expect(message).toContain('decal_sets[3]');
    expect(message).toContain('folder_path');
  });

  it('rejects a non-record decal set', () => {
    for (const value of [null, undefined, 'decal', 42, []]) {
      const message = thrownMessage(() => readMceDecalSet(value, LABEL));
      expect(message).toContain(LABEL);
    }
  });

  it('rejects an unknown key on the decal set', () => {
    expectReaderRejects({...validSet(), unexpected: true}, 'unexpected');
  });

  it('rejects a decal set missing any of its seven keys', () => {
    for (const key of SET_KEYS) {
      const record: Record<string, unknown> = {...validSet()};
      delete record[key];
      expectReaderRejects(record, key);
    }
  });

  it('rejects an empty or non-string id', () => {
    for (const id of ['', 42, null]) {
      expectReaderRejects({...validSet(), id}, 'id');
    }
  });

  it('rejects an empty or non-string name', () => {
    for (const name of ['', 42, null]) {
      expectReaderRejects({...validSet(), name}, 'name');
    }
  });

  it('rejects a relative, empty or non-string folder_path naming the path', () => {
    expectReaderRejects(
      {...validSet(), folder_path: 'Decals/xflqebws_4k'},
      'folder_path',
      'Decals/xflqebws_4k',
    );
    expectReaderRejects({...validSet(), folder_path: ''}, 'folder_path');
    expectReaderRejects({...validSet(), folder_path: 7}, 'folder_path');
  });

  it('rejects a relative, empty or non-string thumbnail_path naming the path', () => {
    expectReaderRejects(
      {...validSet(), thumbnail_path: 'Decals/xflqebws_4K_Diffuse_thumb.webp'},
      'thumbnail_path',
      'Decals/xflqebws_4K_Diffuse_thumb.webp',
    );
    expectReaderRejects({...validSet(), thumbnail_path: ''}, 'thumbnail_path');
    expectReaderRejects({...validSet(), thumbnail_path: null}, 'thumbnail_path');
  });

  it('rejects a non-positive, non-integer or non-number width and height', () => {
    for (const field of ['width', 'height'] as const) {
      for (const value of [0, -1, 1.5, '4096', null]) {
        expectReaderRejects({...validSet(), [field]: value}, field);
      }
    }
  });

  it('rejects maps that is not a record', () => {
    for (const maps of [null, [], 'maps', 12]) {
      expectReaderRejects({...validSet(), maps}, 'maps');
    }
  });

  it('rejects maps missing any of its six keys', () => {
    for (const key of MAP_KEYS) {
      const maps: Record<string, unknown> = {...validMaps()};
      delete maps[key];
      expectReaderRejects({...validSet(), maps}, key);
    }
  });

  it('rejects maps carrying an unknown key', () => {
    const maps = {
      ...validMaps(),
      albedo: {path: `${FOLDER}/xflqebws_4K_Albedo.webp`, color_space: 'sRGB'},
    };
    expectReaderRejects({...validSet(), maps}, 'albedo');
  });

  it('rejects maps carrying an extra companion role key such as roughness or cavity', () => {
    for (const key of ['roughness', 'cavity']) {
      const maps = {
        ...validMaps(),
        [key]: {path: `${FOLDER}/xflqebws_4K_${key}.webp`, color_space: 'Linear'},
      };
      expectReaderRejects({...validSet(), maps}, key);
    }
  });

  it('rejects blank (whitespace-only) id and name', () => {
    expectReaderRejects({...validSet(), id: '   '}, 'id');
    expectReaderRejects({...validSet(), name: '\t\n'}, 'name');
  });

  it('rejects a bare-filename path without a leading slash at every path position', () => {
    expectReaderRejects({...validSet(), folder_path: 'xflqebws_4k'}, 'folder_path', 'xflqebws_4k');
    expectReaderRejects(
      {...validSet(), thumbnail_path: 'xflqebws_4K_Diffuse_thumb.webp'},
      'thumbnail_path',
      'xflqebws_4K_Diffuse_thumb.webp',
    );
    const bare = 'xflqebws_4K_Diffuse.webp';
    expectReaderRejects(
      {...validSet(), maps: {...validMaps(), diffuse: {path: bare, color_space: 'sRGB'}}},
      'diffuse',
      bare,
    );
  });

  it('rejects a map entry that is not a record', () => {
    const maps = {...validMaps(), diffuse: `${FOLDER}/xflqebws_4K_Diffuse.webp`};
    expectReaderRejects({...validSet(), maps}, 'diffuse');
  });

  it('rejects a map entry missing path or color_space for every map', () => {
    for (const key of ENTRY_KEYS) {
      for (const mapKey of MAP_KEYS) {
        const entry: Record<string, unknown> = {...validMaps()[mapKey]};
        delete entry[key];
        const maps = {...validMaps(), [mapKey]: entry};
        expectReaderRejects({...validSet(), maps}, key);
      }
    }
  });

  it('rejects a map entry carrying an unknown key', () => {
    const maps = {
      ...validMaps(),
      diffuse: {...validMaps().diffuse, width: 512},
    };
    expectReaderRejects({...validSet(), maps}, 'width');
  });

  it('rejects a relative, empty or non-string map path naming the path', () => {
    const relative = 'Decals/xflqebws_4k/xflqebws_4K_Normal.webp';
    expectReaderRejects(
      {...validSet(), maps: {...validMaps(), normal: {path: relative, color_space: 'Linear'}}},
      'normal',
      relative,
    );
    for (const path of ['', null, 9]) {
      const maps = {...validMaps(), gloss: {path, color_space: 'Linear'}};
      expectReaderRejects({...validSet(), maps}, 'gloss', 'path');
    }
  });

  it('rejects an empty or non-string color_space naming the key', () => {
    for (const color_space of ['', null, 3]) {
      const maps = {
        ...validMaps(),
        specular: {path: `${FOLDER}/xflqebws_4K_Specular.webp`, color_space},
      };
      expectReaderRejects({...validSet(), maps}, 'specular', 'color_space');
    }
  });
});

describe('readMceDecalSets (Phase 65 D-13/D-15 manifest root reader)', () => {
  it('accepts an array and returns every entry through readMceDecalSet', () => {
    const first = validSet();
    const second: MceDecalSet = {...validSet(), id: 'abc123', name: 'Rock 02'};
    expect(readMceDecalSets([first, second])).toEqual([first, second]);
  });

  it('accepts an empty array', () => {
    expect(readMceDecalSets([])).toEqual([]);
  });

  it('rejects a non-array value naming the label', () => {
    for (const value of [null, {}, 'decal_sets', 42, {length: 0}]) {
      const message = thrownMessage(() => readMceDecalSets(value));
      expect(message).toContain(LABEL);
    }
  });

  it('rejects a malformed entry naming the label and the offending path', () => {
    const malformed = {...validSet(), folder_path: 'Decals/xflqebws_4k'};
    const message = thrownMessage(() => readMceDecalSets([validSet(), malformed]));
    expect(message).toContain(LABEL);
    expect(message).toContain('folder_path');
    expect(message).toContain('Decals/xflqebws_4k');
  });
});
