import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MceImageRef, MceLibraryImageRef } from '../../../types/project';
import type { PhysicPaintAudioAssetRef, PhysicPaintImageLibraryResult } from '../../../types/physicPaint';
import {
  buildConfirmedImageIds,
  buildGalleryEntries,
  useBackgroundAssetPickerController,
  type BackgroundAssetPickerPorts,
} from './BackgroundAssetPickerView';
import { assetUrl } from '../../../lib/ipc';

/**
 * 49-04 (Task 2) controller tests. The picker controller is signal-driven
 * (useSignal/useComputed only — no useState, efx-preact-reactivity). The
 * @preact/signals hook wrappers (useSignal = useMemo(() => signal(v), []),
 * useComputed = useRef + useMemo + a render-context component flag) require a
 * live Preact render context, so the test mocks the two hook wrappers down to
 * the real signal/computed core — the controller behavior under test is the
 * signal state machine, not the hook plumbing. The view component itself is
 * covered by the source-level contract tests in PhysicsPaintStudio.test.ts.
 */

/**
 * 65-09 (CR-01): hook-slot store emulating a mounted Preact component's hook
 * state across re-renders. Each hook call takes the next slot index; a fresh
 * mount (beginRender(true)) clears the slot arrays, a re-render
 * (beginRender(false)) resets the indexes and hands back the same signal,
 * computed and ref slot objects in call order.
 */
const hookSlots = vi.hoisted(() => {
  const signals: unknown[] = [];
  const computeds: unknown[] = [];
  const refs: unknown[] = [];
  let signalIndex = 0;
  let computedIndex = 0;
  let refIndex = 0;
  return {
    beginRender(fresh: boolean) {
      signalIndex = 0;
      computedIndex = 0;
      refIndex = 0;
      if (fresh) {
        signals.length = 0;
        computeds.length = 0;
        refs.length = 0;
      }
    },
    nextSignal<T>(create: () => T): T {
      if (signalIndex >= signals.length) signals.push(create());
      return signals[signalIndex++] as T;
    },
    nextComputed<T>(create: () => T): T {
      if (computedIndex >= computeds.length) computeds.push(create());
      return computeds[computedIndex++] as T;
    },
    nextRef<T>(initial: T): { current: T } {
      if (refIndex >= refs.length) refs.push({ current: initial });
      return refs[refIndex++] as { current: T };
    },
  };
});

vi.mock('@preact/signals', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@preact/signals')>();
  return {
    ...actual,
    useSignal: <Value>(value: Value) => hookSlots.nextSignal(() => actual.signal(value)),
    useComputed: <Value>(compute: () => Value) => hookSlots.nextComputed(() => actual.computed(compute)),
  };
});

vi.mock('preact/hooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('preact/hooks')>();
  return {
    ...actual,
    useRef: <Value>(initial: Value) => hookSlots.nextRef(initial),
  };
});

const sourcePath = resolve(dirname(fileURLToPath(import.meta.url)), 'BackgroundAssetPickerView.tsx');
const source = () => readFileSync(sourcePath, 'utf8');

function image(id: string, originalFilename: string): MceImageRef {
  return {
    id,
    original_filename: originalFilename,
    relative_path: `assets/${originalFilename}`,
    thumbnail_relative_path: `thumbs/${originalFilename}`,
    width: 100,
    height: 100,
    format: 'png',
  };
}

function createPorts(overrides: Partial<BackgroundAssetPickerPorts> = {}): BackgroundAssetPickerPorts {
  return {
    requestLibrary: vi.fn(async (): Promise<PhysicPaintImageLibraryResult> => ({ ok: true, images: [], projectDir: '/proj', operationId: 'op-1' })),
    importFiles: vi.fn(async (): Promise<void> => undefined),
    openDialog: vi.fn(async (): Promise<string[] | null> => null),
    sortImages: vi.fn((images: readonly MceImageRef[]) => [...images]),
    refreshLibrary: vi.fn(async (): Promise<MceImageRef[]> => []),
    ...overrides,
  };
}

function createHarness(ports: BackgroundAssetPickerPorts) {
  let rendered = false;
  const render = () => {
    hookSlots.beginRender(!rendered);
    rendered = true;
    return useBackgroundAssetPickerController(ports);
  };
  return { render };
}

describe('useBackgroundAssetPickerController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts closed with an empty selection and disabled Confirm (S2 idle)', () => {
    const harness = createHarness(createPorts());
    const controller = harness.render();
    expect(controller.open.value).toBe(false);
    expect(controller.images.value).toEqual([]);
    expect(controller.selectedIds.value).toEqual([]);
    expect(controller.selectedCount.value).toBe(0);
    expect(controller.confirmDisabled.value).toBe(true);
    expect(controller.status.value).toEqual({ kind: 'idle' });
    expect(controller.importing.value).toBe(false);
  });

  it('populates the library and project directory on open (Task 1 bridge consumer)', async () => {
    const images = [image('a', 'shot_1.png'), image('b', 'shot_2.png')];
    const ports = createPorts({
      requestLibrary: vi.fn(async () => ({ ok: true, images, projectDir: '/proj', operationId: 'op-1' })),
    });
    const harness = createHarness(ports);
    const controller = harness.render();
    await controller.openPicker();
    expect(controller.open.value).toBe(true);
    expect(controller.images.value).toEqual(images);
    expect(controller.projectDir.value).toBe('/proj');
    expect(controller.status.value).toEqual({ kind: 'idle' });
    expect(ports.requestLibrary).toHaveBeenCalledTimes(1);
  });

  it('surfaces the bridge error state without opening the grid (fail-closed)', async () => {
    const ports = createPorts({
      requestLibrary: vi.fn(async () => ({ ok: false, images: [], projectDir: '', operationId: 'op-1', error: 'Library unavailable.' })),
    });
    const harness = createHarness(ports);
    const controller = harness.render();
    await controller.openPicker();
    expect(controller.open.value).toBe(true);
    expect(controller.images.value).toEqual([]);
    expect(controller.status.value).toEqual({ kind: 'error', message: 'Library unavailable.' });
  });

  it('never populates a picker that was closed while the request was in flight', async () => {
    let resolveRequest: (value: PhysicPaintImageLibraryResult) => void = () => undefined;
    const ports = createPorts({
      requestLibrary: vi.fn(() => new Promise<PhysicPaintImageLibraryResult>((resolve) => { resolveRequest = resolve; })),
    });
    const harness = createHarness(ports);
    const controller = harness.render();
    const pending = controller.openPicker();
    controller.cancel();
    resolveRequest({ ok: true, images: [image('a', 'shot_1.png')], projectDir: '/proj', operationId: 'op-1' });
    await pending;
    expect(controller.open.value).toBe(false);
    expect(controller.images.value).toEqual([]);
  });

  it('toggles selection and drives the Confirm-disabled computed', () => {
    const images = [image('a', 'shot_1.png'), image('b', 'shot_2.png')];
    const ports = createPorts({
      requestLibrary: vi.fn(async () => ({ ok: true, images, projectDir: '/proj', operationId: 'op-1' })),
    });
    const harness = createHarness(ports);
    const controller = harness.render();
    controller.toggleSelect('a');
    expect(controller.selectedIds.value).toEqual(['a']);
    expect(controller.selectedCount.value).toBe(1);
    expect(controller.confirmDisabled.value).toBe(false);
    controller.toggleSelect('b');
    expect(controller.selectedIds.value).toEqual(['a', 'b']);
    expect(controller.selectedCount.value).toBe(2);
    controller.toggleSelect('a');
    expect(controller.selectedIds.value).toEqual(['b']);
    expect(controller.selectedCount.value).toBe(1);
  });

  it('imports dialog-selected paths and refreshes the library in place (in-picker Import)', async () => {
    const initial = [image('a', 'shot_1.png')];
    const afterImport = [image('a', 'shot_1.png'), image('c', 'shot_3.png')];
    const ports = createPorts({
      requestLibrary: vi.fn(async () => ({ ok: true, images: initial, projectDir: '/proj', operationId: 'op-1' })),
      openDialog: vi.fn(async () => ['/proj/assets/shot_3.png']),
      importFiles: vi.fn(async () => undefined),
      refreshLibrary: vi.fn(async () => afterImport),
    });
    const harness = createHarness(ports);
    const controller = harness.render();
    await controller.openPicker();
    await controller.importImages();
    expect(ports.openDialog).toHaveBeenCalledTimes(1);
    expect(ports.importFiles).toHaveBeenCalledWith(['/proj/assets/shot_3.png'], '/proj');
    expect(controller.images.value).toEqual(afterImport);
    expect(controller.status.value).toEqual({ kind: 'idle' });
    expect(controller.importing.value).toBe(false);
  });

  it('keeps the picker open and reports the error when the import path fails', async () => {
    const ports = createPorts({
      requestLibrary: vi.fn(async () => ({ ok: true, images: [], projectDir: '/proj', operationId: 'op-1' })),
      openDialog: vi.fn(async () => ['/proj/assets/shot_3.png']),
      importFiles: vi.fn(async () => { throw new Error('Import failed'); }),
    });
    const harness = createHarness(ports);
    const controller = harness.render();
    await controller.openPicker();
    await controller.importImages();
    expect(controller.open.value).toBe(true);
    expect(controller.status.value).toEqual({ kind: 'error', message: 'Error: Import failed' });
    expect(controller.importing.value).toBe(false);
  });

  it('reports a missing project directory before attempting the import', async () => {
    const ports = createPorts({
      requestLibrary: vi.fn(async () => ({ ok: true, images: [], projectDir: '', operationId: 'op-1' })),
      openDialog: vi.fn(async () => ['/proj/assets/shot_3.png']),
    });
    const harness = createHarness(ports);
    const controller = harness.render();
    await controller.openPicker();
    await controller.importImages();
    expect(ports.importFiles).not.toHaveBeenCalled();
    expect(controller.status.value).toEqual({ kind: 'error', message: 'No project directory is open.' });
  });

  it('cancel closes the picker and clears the selection and error state', async () => {
    const ports = createPorts({
      requestLibrary: vi.fn(async () => ({ ok: false, images: [], projectDir: '', operationId: 'op-1', error: 'Library unavailable.' })),
    });
    const harness = createHarness(ports);
    const controller = harness.render();
    await controller.openPicker();
    controller.toggleSelect('a');
    controller.cancel();
    expect(controller.open.value).toBe(false);
    expect(controller.selectedIds.value).toEqual([]);
    expect(controller.status.value).toEqual({ kind: 'idle' });
  });
});

describe('buildConfirmedImageIds — D-02 natural original-filename ordering', () => {
  it('emits the confirmed selection ordered by original filename, never by click order or asset UUID', () => {
    const images = [
      image('uuid-b', 'shot_10.png'),
      image('uuid-a', 'shot_1.png'),
      image('uuid-c', 'shot_2.png'),
    ];
    // Click order is deliberately NOT natural order.
    const selectedIds = ['uuid-c', 'uuid-b', 'uuid-a'];
    const naturalSort = (rows: readonly MceImageRef[]) =>
      [...rows].sort((left, right) =>
        left.original_filename.localeCompare(right.original_filename, undefined, { numeric: true, sensitivity: 'base' }),
      );
    const sorted = buildConfirmedImageIds(images, selectedIds, naturalSort);
    expect(sorted).toEqual(['uuid-a', 'uuid-c', 'uuid-b']);
  });

  it('emits an empty array when nothing is selected', () => {
    const images = [image('a', 'shot_1.png')];
    expect(buildConfirmedImageIds(images, [], (rows) => [...rows])).toEqual([]);
  });
});

/* ----------------------------------------------------------------------------
 * 52.5-01b Task 2 RED — kind 'audio' gallery mode (D-02 single entry point,
 * D-03 gallery is the only import seam, DOC-SND-02). The controller shape is
 * duck-typed loosely so the pre-GREEN file still type-checks (01a idiom):
 * `audioAssets` and the `kind` parameter exist only after GREEN.
 * ------------------------------------------------------------------------- */

function audioAsset(id: string, name: string): PhysicPaintAudioAssetRef {
  return { id, name, sourcePath: `/Users/test/Music/${name}` };
}

type AudioPickerController = ReturnType<typeof useBackgroundAssetPickerController> & {
  audioAssets?: { value: PhysicPaintAudioAssetRef[] };
};

function renderAudioPicker(
  ports: BackgroundAssetPickerPorts,
  kind?: 'image' | 'audio',
): AudioPickerController {
  hookSlots.beginRender(true);
  return (useBackgroundAssetPickerController as unknown as (
    ports: BackgroundAssetPickerPorts,
    kind?: 'image' | 'audio',
  ) => AudioPickerController)(ports, kind);
}

function audioPorts(assets: readonly PhysicPaintAudioAssetRef[]): BackgroundAssetPickerPorts {
  return createPorts({
    requestLibrary: vi.fn(async () => ({
      ok: true,
      images: [],
      projectDir: '/proj',
      operationId: 'op-1',
      audioAssets: [...assets],
    })),
  });
}

describe("BackgroundAssetPickerView kind='audio' (52.5-01b Task 2 RED)", () => {
  it("(t1) kind='audio' maps the requestLibrary result's audioAssets into the listing signal", async () => {
    const assets = [audioAsset('snd-a', 'loop.wav'), audioAsset('snd-b', 'voice.mp3')];
    const controller = renderAudioPicker(audioPorts(assets), 'audio');
    await controller.openPicker();
    expect(controller.open.value).toBe(true);
    // The image listing stays EMPTY in audio mode (the result carries no images).
    expect(controller.images.value).toEqual([]);
    // The audio listing maps the result's audioAssets (RED: signal missing).
    // JSON compare keeps the failure payload on ONE line — a multi-line
    // pretty-format array dump corrupts the TAP YAML (01a/01b evidence pitfall).
    expect(JSON.stringify(controller.audioAssets?.value)).toBe(JSON.stringify(assets));
  });

  it("(t2) kind='audio' Confirm path emits exactly one asset id (D-01 singleton)", async () => {
    const assets = [audioAsset('snd-a', 'loop.wav'), audioAsset('snd-b', 'voice.mp3')];
    const controller = renderAudioPicker(audioPorts(assets), 'audio');
    await controller.openPicker();
    controller.toggleSelect('snd-a');
    controller.toggleSelect('snd-b');
    // Audio selection is SINGLE-select: the second pick replaces, never
    // accumulates. JSON compare keeps the failure payload one line (TAP YAML).
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['snd-b']));
    const mod = (await import('./BackgroundAssetPickerView')) as {
      buildConfirmedAudioIds?: (
        assets: readonly PhysicPaintAudioAssetRef[],
        selectedIds: readonly string[],
      ) => string[];
    };
    const emitted = mod.buildConfirmedAudioIds?.(assets, controller.selectedIds.value) ?? [];
    expect(JSON.stringify(emitted)).toBe(JSON.stringify(['snd-b']));
    expect(emitted.length).toBe(1);
  });

  it('(t3) the view renders audio filename tiles without thumbnails and confirms through the audio path', () => {
    const code = source();
    // Custom short-message check: `expect(code).toContain(...)` would print the
    // ENTIRE source file into the TAP diagnostic, which breaks the RED
    // evidence parser (01a pitfall — keep failure payloads small).
    const required = [
      "kind?: 'image' | 'audio'",
      "props.kind === 'audio'",
      'audioAssets',
      'buildConfirmedAudioIds',
      // Audio tiles are filename-only — the thumbnail <img> rides the image branch only.
      "{props.kind === 'audio' ? (",
    ];
    const missing = required.filter((needle) => !code.includes(needle));
    if (missing.length > 0) {
      throw new Error(`view source missing audio-mode markers: ${missing.join(' | ')}`);
    }
  });
});

/* ----------------------------------------------------------------------------
 * 65-06 Task 2 RED — kind 'reference' decal gallery mode (D-01/D-12/D-14/D-15/
 * D-16/D-17). The controller shape is duck-typed loosely so the pre-GREEN file
 * still type-checks (01a/52.5-01b idiom): `decalRefs`, the two reference ports
 * and the 'reference' kind exist only after GREEN. Failures assert on scalars
 * and JSON strings so the TAP diagnostic stays one line (evidence pitfall).
 * ------------------------------------------------------------------------- */

function decalRef(id: string, filename: string): MceLibraryImageRef {
  return {
    id,
    original_filename: filename,
    source_path: `/decal-library/${id}/maps/${id}_diffuse.webp`,
    thumbnail_path: `/decal-library/${id}/maps/${id}_thumbnail.webp`,
    width: 2048,
    height: 2048,
    format: 'webp',
  };
}

type ReferencePickerPorts = BackgroundAssetPickerPorts & {
  importDecalPacks?: (paths: string[]) => Promise<{ decalIds: string[] }>;
  refreshDecalLibrary?: () => Promise<MceLibraryImageRef[]>;
};

type ReferencePickerController = ReturnType<typeof useBackgroundAssetPickerController> & {
  decalRefs?: { value: MceLibraryImageRef[] };
};

function renderReferencePicker(
  ports: ReferencePickerPorts,
  kind?: 'image' | 'audio' | 'reference',
): ReferencePickerController {
  hookSlots.beginRender(true);
  return (useBackgroundAssetPickerController as unknown as (
    ports: ReferencePickerPorts,
    kind?: 'image' | 'audio' | 'reference',
  ) => ReferencePickerController)(ports, kind);
}

function createReferenceHarness(ports: ReferencePickerPorts) {
  let rendered = false;
  const render = (): ReferencePickerController => {
    hookSlots.beginRender(!rendered);
    rendered = true;
    return (useBackgroundAssetPickerController as unknown as (
      ports: ReferencePickerPorts,
      kind?: 'image' | 'audio' | 'reference',
    ) => ReferencePickerController)(ports, 'reference');
  };
  return { render };
}

function referencePorts(
  refs: readonly MceLibraryImageRef[],
  overrides: Partial<ReferencePickerPorts> = {},
): ReferencePickerPorts {
  const base: ReferencePickerPorts = createPorts({
    requestLibrary: vi.fn(async () => ({
      ok: true,
      images: [],
      projectDir: '/proj',
      operationId: 'op-1',
      decalRefs: [...refs],
    })),
  });
  return { ...base, ...overrides };
}

describe("BackgroundAssetPickerView kind='reference' (65-06 Task 2 RED)", () => {
  it("(r1) kind='reference' fills the decalRefs signal from result.decalRefs and clears it for other kinds", async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const controller = renderReferencePicker(referencePorts(refs), 'reference');
    await controller.openPicker();
    expect(Array.isArray(controller.decalRefs?.value)).toBe(true);
    expect(JSON.stringify(controller.decalRefs?.value)).toBe(JSON.stringify(refs));
    const imageController = renderReferencePicker(referencePorts(refs), 'image');
    await imageController.openPicker();
    expect(JSON.stringify(imageController.decalRefs?.value ?? null)).toBe('[]');
    const audioController = renderReferencePicker(referencePorts(refs), 'audio');
    await audioController.openPicker();
    expect(JSON.stringify(audioController.decalRefs?.value ?? null)).toBe('[]');
    const failed = renderReferencePicker(
      referencePorts(refs, {
        requestLibrary: vi.fn(async () => ({
          ok: false,
          images: [],
          projectDir: '',
          operationId: 'op-1',
          error: 'Library unavailable.',
        })),
      }),
      'reference',
    );
    await failed.openPicker();
    expect(JSON.stringify(failed.decalRefs?.value ?? null)).toBe('[]');
  });

  it('(r2) reference selection is single-select — a second pick replaces, tapping the selected id clears', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const controller = renderReferencePicker(referencePorts(refs), 'reference');
    await controller.openPicker();
    controller.toggleSelect('img-a');
    controller.toggleSelect('decal-ground02');
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['decal-ground02']));
    controller.toggleSelect('img-b');
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['img-b']));
    controller.toggleSelect('img-b');
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
  });

  it('(r3) buildConfirmedReferenceIds returns at most one id — the first selected id present in the listing', async () => {
    const mod = (await import('./BackgroundAssetPickerView')) as {
      buildConfirmedReferenceIds?: (
        images: readonly MceImageRef[],
        decalRefs: readonly MceLibraryImageRef[],
        selectedIds: readonly string[],
      ) => string[];
    };
    const images = [image('img-a', 'shot_1.png')];
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const build = (...args: [readonly MceImageRef[], readonly MceLibraryImageRef[], readonly string[]]) =>
      mod.buildConfirmedReferenceIds?.(...args) ?? [];
    expect(typeof mod.buildConfirmedReferenceIds).toBe('function');
    expect(JSON.stringify(build(images, refs, ['stale-id', 'decal-ground02']))).toBe(
      JSON.stringify(['decal-ground02']),
    );
    expect(JSON.stringify(build(images, refs, ['img-a', 'decal-ground02']))).toBe(JSON.stringify(['img-a']));
    expect(JSON.stringify(build(images, refs, ['stale-id']))).toBe(JSON.stringify([]));
    expect(JSON.stringify(build(images, refs, []))).toBe(JSON.stringify([]));
  });

  it('(r4) reference import routes .json paths (case-insensitive) to importDecalPacks, images to importFiles, and auto-selects the first decal id', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const importDecalPacks = vi.fn(async (): Promise<{ decalIds: string[] }> => ({ decalIds: ['decal-ground02'] }));
    const importFiles = vi.fn(async (): Promise<void> => undefined);
    const refreshDecalLibrary = vi.fn(async (): Promise<MceLibraryImageRef[]> => refs);
    const afterImages = [image('img-a', 'shot_1.png')];
    const controller = renderReferencePicker(
      referencePorts(refs, {
        openDialog: vi.fn(async () => [
          '/packs/Ground02.json',
          '/packs/Other.JSON',
          '/images/shot_1.png',
          '/images/shot_2.JPEG',
        ]),
        importDecalPacks,
        importFiles,
        refreshLibrary: vi.fn(async (): Promise<MceImageRef[]> => afterImages),
        refreshDecalLibrary,
      }),
      'reference',
    );
    await controller.openPicker();
    await controller.importImages();
    expect(importDecalPacks).toHaveBeenCalledTimes(1);
    expect(JSON.stringify((importDecalPacks.mock.calls[0] as unknown[])[0])).toBe(
      JSON.stringify(['/packs/Ground02.json', '/packs/Other.JSON']),
    );
    expect(importFiles).toHaveBeenCalledTimes(1);
    expect(JSON.stringify((importFiles.mock.calls[0] as unknown[])[0])).toBe(
      JSON.stringify(['/images/shot_1.png', '/images/shot_2.JPEG']),
    );
    expect(refreshDecalLibrary).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['decal-ground02']));
    expect(JSON.stringify(controller.decalRefs?.value ?? null)).toBe(JSON.stringify(refs));
    expect(JSON.stringify(controller.images.value)).toBe(JSON.stringify(afterImages));
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
  });

  it("(r5) a reference JSON import without the importDecalPacks port fails closed with 'Decal import is unavailable'", async () => {
    const importFiles = vi.fn(async (): Promise<void> => undefined);
    const controller = renderReferencePicker(
      referencePorts([], {
        openDialog: vi.fn(async () => ['/packs/Ground02.json']),
        importFiles,
      }),
      'reference',
    );
    await controller.openPicker();
    await controller.importImages();
    expect(JSON.stringify(controller.status.value)).toBe(
      JSON.stringify({ kind: 'error', message: 'Decal import is unavailable' }),
    );
    expect(importFiles).toHaveBeenCalledTimes(0);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
  });

  it('(r6) a rejected importDecalPacks sets status error with the rejection message and selects nothing', async () => {
    const namedError = "decal_sets[]: missing key 'maps'.";
    const controller = renderReferencePicker(
      referencePorts([], {
        openDialog: vi.fn(async () => ['/packs/Broken.json']),
        importDecalPacks: vi.fn(async () => {
          throw new Error(namedError);
        }),
      }),
      'reference',
    );
    await controller.openPicker();
    await controller.importImages();
    expect(controller.status.value.kind).toBe('error');
    expect(controller.status.value.kind === 'error' ? controller.status.value.message : '').toContain(namedError);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
  });

  it('(r7) the reference tile renders its thumbnail from the absolute thumbnail_path and lists decalRefs', () => {
    const code = source();
    const required = [
      "export type BackgroundAssetPickerKind = 'image' | 'audio' | 'reference'",
      'decalRefs',
      'importDecalPacks',
      'refreshDecalLibrary',
      'buildConfirmedReferenceIds',
      'assetUrl(ref.thumbnail_path)',
      'src={entry.thumbnailUrl}',
    ];
    const missing = required.filter((needle) => !code.includes(needle));
    if (missing.length > 0) {
      throw new Error(`view source missing reference-mode markers: ${missing.join(' | ')}`);
    }
    const forbidden = ['`${props.projectDir}/${ref.thumbnail_path}`', 'ref.maps'];
    const present = forbidden.filter((needle) => code.includes(needle));
    if (present.length > 0) {
      throw new Error(`view source forbidden decal-thumbnail markers: ${present.join(' | ')}`);
    }
  });
});

/* ----------------------------------------------------------------------------
 * 65-03 Task 1 RED — reference single-select hardening and the PNG/JPEG alpha
 * route (D-01, D-08, D-15, D-16, PROJ-01). Controller rows use the duck-typed
 * reference harness above; the two new helpers are imported dynamically so the
 * pre-GREEN file still type-checks. Failures assert on scalars / JSON strings
 * to keep the TAP diagnostic on one line.
 * ------------------------------------------------------------------------- */

describe('BackgroundAssetPickerView reference hardening and PNG/JPEG route (65-03 Task 1 RED)', () => {
  it('(h1) reopening the picker clears a previous selection and status; a failed reopen clears decalRefs and selection', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    let libraryOk = true;
    const requestLibrary = vi.fn(async (): Promise<PhysicPaintImageLibraryResult> =>
      libraryOk
        ? {
            ok: true,
            images: [image('img-a', 'shot_1.png')],
            projectDir: '/proj',
            operationId: 'op-1',
            decalRefs: [...refs],
          }
        : { ok: false, images: [], projectDir: '', operationId: 'op-1', error: 'Library unavailable.' },
    );
    const controller = renderReferencePicker(referencePorts(refs, { requestLibrary }), 'reference');
    await controller.openPicker();
    controller.toggleSelect('img-a');
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['img-a']));
    await controller.openPicker();
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    controller.toggleSelect('decal-ground02');
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['decal-ground02']));
    libraryOk = false;
    await controller.openPicker();
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(JSON.stringify(controller.decalRefs?.value ?? null)).toBe(JSON.stringify([]));
    expect(controller.status.value.kind).toBe('error');
  });

  it('(h2) reference toggle replaces across image and decal tiles and Confirm is disabled at zero selection', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp'), decalRef('decal-rock03', 'Rock03_diffuse.webp')];
    const controller = renderReferencePicker(referencePorts(refs), 'reference');
    await controller.openPicker();
    expect(controller.confirmDisabled.value).toBe(true);
    controller.toggleSelect('decal-ground02');
    expect(controller.confirmDisabled.value).toBe(false);
    controller.toggleSelect('img-a');
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['img-a']));
    controller.toggleSelect('decal-rock03');
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['decal-rock03']));
    expect(controller.confirmDisabled.value).toBe(false);
    controller.toggleSelect('decal-rock03');
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(controller.confirmDisabled.value).toBe(true);
  });

  it('(h3) buildConfirmedReferenceIds collapses duplicate selections and ignores ids absent from both lists', async () => {
    const mod = (await import('./BackgroundAssetPickerView')) as {
      buildConfirmedReferenceIds?: (
        images: readonly MceImageRef[],
        decalRefs: readonly MceLibraryImageRef[],
        selectedIds: readonly string[],
      ) => string[];
    };
    const images = [image('img-a', 'shot_1.png')];
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const build = (...args: [readonly MceImageRef[], readonly MceLibraryImageRef[], readonly string[]]) =>
      mod.buildConfirmedReferenceIds?.(...args) ?? [];
    expect(JSON.stringify(build(images, refs, ['img-a', 'img-a', 'decal-ground02']))).toBe(JSON.stringify(['img-a']));
    expect(JSON.stringify(build(images, refs, ['ghost', 'decal-ground02', 'decal-ground02']))).toBe(
      JSON.stringify(['decal-ground02']),
    );
    expect(JSON.stringify(build(images, refs, ['ghost-a', 'ghost-b']))).toBe(JSON.stringify([]));
  });

  it('(h4) isSingleSelectKind marks audio and reference as single-select and image as multi-select', async () => {
    const mod = (await import('./BackgroundAssetPickerView')) as {
      isSingleSelectKind?: (kind: 'image' | 'audio' | 'reference') => boolean;
    };
    expect(typeof mod.isSingleSelectKind).toBe('function');
    const isSingle = mod.isSingleSelectKind ?? (() => false);
    expect(isSingle('audio')).toBe(true);
    expect(isSingle('reference')).toBe(true);
    expect(isSingle('image')).toBe(false);
  });

  it('(h5) isDecalPackJsonPath detects .json suffixes case-insensitively and no other path', async () => {
    const mod = (await import('./BackgroundAssetPickerView')) as {
      isDecalPackJsonPath?: (path: string) => boolean;
    };
    expect(typeof mod.isDecalPackJsonPath).toBe('function');
    const check = mod.isDecalPackJsonPath ?? (() => false);
    for (const path of ['/packs/Ground02.json', '/packs/Ground02.JSON', '/packs/Ground02.Json']) {
      expect(check(path)).toBe(true);
    }
    for (const path of ['/packs/Ground02.png', '/packs/json/Ground02.png', '/packs/Ground02.jpeg', '']) {
      expect(check(path)).toBe(false);
    }
  });

  it('(h6) PNG and JPEG reference picks route verbatim to importFiles, never importDecalPacks, and refresh the library', async () => {
    const importFiles = vi.fn(async (): Promise<void> => undefined);
    const importDecalPacks = vi.fn(async (): Promise<{ decalIds: string[] }> => ({ decalIds: [] }));
    const afterImages = [image('img-a', 'alpha.png')];
    const refreshLibrary = vi.fn(async (): Promise<MceImageRef[]> => afterImages);
    const controller = renderReferencePicker(
      referencePorts([], {
        openDialog: vi.fn(async () => ['/proj/assets/alpha.PNG', '/proj/assets/photo.JPEG']),
        importFiles,
        importDecalPacks,
        refreshLibrary,
      }),
      'reference',
    );
    await controller.openPicker();
    await controller.importImages();
    expect(importFiles).toHaveBeenCalledTimes(1);
    expect(JSON.stringify((importFiles.mock.calls[0] as unknown[])[0])).toBe(
      JSON.stringify(['/proj/assets/alpha.PNG', '/proj/assets/photo.JPEG']),
    );
    expect(importDecalPacks).toHaveBeenCalledTimes(0);
    expect(refreshLibrary).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(controller.images.value)).toBe(JSON.stringify(afterImages));
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
  });

  it('(h7) a dialog holding one pack JSON and one PNG routes each path to its own port', async () => {
    const importDecalPacks = vi.fn(async (): Promise<{ decalIds: string[] }> => ({ decalIds: ['decal-ground02'] }));
    const importFiles = vi.fn(async (): Promise<void> => undefined);
    const controller = renderReferencePicker(
      referencePorts([], {
        openDialog: vi.fn(async () => ['/packs/Ground02.json', '/images/shot_1.png']),
        importDecalPacks,
        importFiles,
      }),
      'reference',
    );
    await controller.openPicker();
    await controller.importImages();
    expect(importDecalPacks).toHaveBeenCalledTimes(1);
    expect(JSON.stringify((importDecalPacks.mock.calls[0] as unknown[])[0])).toBe(JSON.stringify(['/packs/Ground02.json']));
    expect(importFiles).toHaveBeenCalledTimes(1);
    expect(JSON.stringify((importFiles.mock.calls[0] as unknown[])[0])).toBe(JSON.stringify(['/images/shot_1.png']));
  });

  it('(h8) audio stays single-select and image stays multi-select (D-16 regression)', async () => {
    const audioController = renderReferencePicker(
      referencePorts([], {
        requestLibrary: vi.fn(async () => ({
          ok: true,
          images: [],
          audioAssets: [audioAsset('audio-a', 'wind.wav'), audioAsset('audio-b', 'rain.wav')],
          projectDir: '/proj',
          operationId: 'op-1',
        })),
      }),
      'audio',
    );
    await audioController.openPicker();
    audioController.toggleSelect('audio-a');
    audioController.toggleSelect('audio-b');
    expect(JSON.stringify(audioController.selectedIds.value)).toBe(JSON.stringify(['audio-b']));
    audioController.toggleSelect('audio-b');
    expect(JSON.stringify(audioController.selectedIds.value)).toBe(JSON.stringify([]));
    const imageController = renderReferencePicker(
      referencePorts([], {
        requestLibrary: vi.fn(async () => ({
          ok: true,
          images: [image('a', 'shot_1.png'), image('b', 'shot_2.png')],
          projectDir: '/proj',
          operationId: 'op-1',
        })),
      }),
      'image',
    );
    await imageController.openPicker();
    imageController.toggleSelect('a');
    imageController.toggleSelect('b');
    expect(JSON.stringify(imageController.selectedIds.value)).toBe(JSON.stringify(['a', 'b']));
  });

  it('(h9) controller source uses the isSingleSelectKind helper in toggleSelect and the isDecalPackJsonPath helper in importImages', () => {
    const code = source();
    const missing = [
      'export function isSingleSelectKind(',
      'if (isSingleSelectKind(kind)) {',
      'export function isDecalPackJsonPath(',
      'isDecalPackJsonPath(path)',
    ].filter((needle) => !code.includes(needle));
    if (missing.length > 0) {
      throw new Error(`view source missing helper markers: ${missing.join(' | ')}`);
    }
  });
});

/* ----------------------------------------------------------------------------
 * 65-03 Task 2 RED — inline conversion progress, cancel during conversion and
 * Diffuse auto-select (D-02, D-04, D-05, D-12, D-17). The controller shape and
 * the two new ports are duck-typed so the pre-GREEN file still type-checks.
 * ------------------------------------------------------------------------- */

type ConversionStatus = { kind: string; percent?: number; message?: string };

type ConversionPickerController = {
  open: { value: boolean };
  images: { value: MceImageRef[] };
  decalRefs?: { value: MceLibraryImageRef[] };
  selectedIds: { value: string[] };
  status: { value: unknown };
  importing: { value: boolean };
  converting?: { value: boolean };
  openPicker: () => Promise<void>;
  toggleSelect: (imageId: string) => void;
  cancel: () => void;
  importImages: () => Promise<void>;
};

type ConversionPickerPorts = ReferencePickerPorts & {
  subscribeConversionProgress?: (listener: (progress: { jsonPath: string; percent: number }) => void) => () => void;
  cancelDecalImport?: (paths: readonly string[], batchId?: number) => Promise<void>;
  beginDecalConversionBatch?: (paths: readonly string[]) => Promise<number>;
  finishDecalConversionBatch?: (batchId: number) => Promise<void>;
  importDecalPacks?: (paths: string[], batchId?: number) => Promise<{ decalIds: string[] }>;
};

function conversionPorts(
  refs: readonly MceLibraryImageRef[],
  overrides: Partial<ConversionPickerPorts> = {},
): ConversionPickerPorts {
  return { ...referencePorts(refs), ...overrides };
}

function renderConversionPicker(
  ports: ConversionPickerPorts,
  kind?: 'image' | 'audio' | 'reference',
): ConversionPickerController {
  hookSlots.beginRender(true);
  return (useBackgroundAssetPickerController as unknown as (
    ports: ConversionPickerPorts,
    kind?: 'image' | 'audio' | 'reference',
  ) => ConversionPickerController)(ports, kind);
}

async function flushUntil(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 50 && !predicate(); i += 1) {
    await Promise.resolve();
  }
}

function progressPort() {
  let listener: ((progress: unknown) => void) | null = null;
  let active = true;
  const unsubscribe = vi.fn(() => {
    active = false;
  });
  const subscribeConversionProgress = vi.fn(
    (callback: (progress: { jsonPath: string; percent: number }) => void) => {
      listener = callback as (progress: unknown) => void;
      return unsubscribe;
    },
  );
  return {
    subscribeConversionProgress,
    unsubscribe,
    emit: (progress: unknown) => {
      if (active) listener?.(progress);
    },
    emitIgnoringUnsubscribe: (progress: unknown) => {
      listener?.(progress);
    },
  };
}

const statusOf = (controller: ConversionPickerController) => controller.status.value as ConversionStatus;

describe('BackgroundAssetPickerView reference conversion progress and cancel (65-03 Task 2 RED)', () => {
  it('(c1) reference conversion drives converting status from 0 through active-path progress and settles idle with the first decal auto-selected', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const afterImages = [image('img-a', 'shot_1.png')];
    let resolveImport: (value: { decalIds: string[] }) => void = () => undefined;
    const importDecalPacks = vi.fn(
      () => new Promise<{ decalIds: string[] }>((resolve) => {
        resolveImport = resolve;
      }),
    );
    const progress = progressPort();
    const importFiles = vi.fn(async (): Promise<void> => undefined);
    const refreshLibrary = vi.fn(async (): Promise<MceImageRef[]> => afterImages);
    const refreshDecalLibrary = vi.fn(async (): Promise<MceLibraryImageRef[]> => refs);
    const controller = renderConversionPicker(
      conversionPorts(refs, {
        openDialog: vi.fn(async () => ['/packs/Ground02.json', '/images/shot_1.png']),
        importDecalPacks,
        importFiles,
        refreshLibrary,
        refreshDecalLibrary,
        subscribeConversionProgress: progress.subscribeConversionProgress,
      }),
      'reference',
    );
    await controller.openPicker();
    const importing = controller.importImages();
    await Promise.resolve();
    await Promise.resolve();
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'converting', percent: 0 }));
    expect(controller.converting?.value).toBe(true);
    expect(progress.subscribeConversionProgress).toHaveBeenCalledTimes(1);
    progress.emit({ jsonPath: '/packs/Ground02.json', percent: 25 });
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'converting', percent: 25 }));
    // Foreign jsonPath ignored.
    progress.emit({ jsonPath: '/packs/Other.json', percent: 90 });
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'converting', percent: 25 }));
    // Decreasing percent ignored.
    progress.emit({ jsonPath: '/packs/Ground02.json', percent: 10 });
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'converting', percent: 25 }));
    // Invalid payload events ignored.
    progress.emit({ jsonPath: '/packs/Ground02.json', percent: 150 });
    progress.emit({ jsonPath: '', percent: 40 });
    progress.emit(null);
    progress.emit({ jsonPath: '/packs/Ground02.json', percent: '50' });
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'converting', percent: 25 }));
    progress.emit({ jsonPath: '/packs/Ground02.json', percent: 100 });
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'converting', percent: 100 }));
    resolveImport({ decalIds: ['decal-ground02'] });
    await importing;
    expect(progress.unsubscribe).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    expect(controller.converting?.value).toBe(false);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['decal-ground02']));
    expect(JSON.stringify(controller.decalRefs?.value ?? null)).toBe(JSON.stringify(refs));
    expect(JSON.stringify(controller.images.value)).toBe(JSON.stringify(afterImages));
    expect(refreshLibrary).toHaveBeenCalledTimes(1);
    expect(refreshDecalLibrary).toHaveBeenCalledTimes(1);
    expect(importFiles).toHaveBeenCalledTimes(1);
    expect(JSON.stringify((importFiles.mock.calls[0] as unknown[])[0])).toBe(JSON.stringify(['/images/shot_1.png']));
    expect(controller.importing.value).toBe(false);
    // Events after unsubscribe never change the status.
    progress.emitIgnoringUnsubscribe({ jsonPath: '/packs/Ground02.json', percent: 50 });
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
  });

  it('(c2) cancel during conversion keeps the picker open at idle, clears selection, cancels active json paths only and ignores the late result', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    let resolveImport: (value: { decalIds: string[] }) => void = () => undefined;
    const importDecalPacks = vi.fn(
      () => new Promise<{ decalIds: string[] }>((resolve) => {
        resolveImport = resolve;
      }),
    );
    const cancelDecalImport = vi.fn(async (_paths: readonly string[]): Promise<void> => undefined);
    const progress = progressPort();
    const importFiles = vi.fn(async (): Promise<void> => undefined);
    const refreshLibrary = vi.fn(async (): Promise<MceImageRef[]> => [image('img-a', 'shot_1.png')]);
    const refreshDecalLibrary = vi.fn(async (): Promise<MceLibraryImageRef[]> => refs);
    const controller = renderConversionPicker(
      conversionPorts(refs, {
        openDialog: vi.fn(async () => ['/packs/Ground02.json', '/packs/Other.json', '/images/shot_1.png']),
        importDecalPacks,
        cancelDecalImport,
        subscribeConversionProgress: progress.subscribeConversionProgress,
        importFiles,
        refreshLibrary,
        refreshDecalLibrary,
      }),
      'reference',
    );
    await controller.openPicker();
    controller.toggleSelect('img-a');
    const importing = controller.importImages();
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.open.value).toBe(true);
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'converting', percent: 0 }));
    progress.emit({ jsonPath: '/packs/Other.json', percent: 60 });
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'converting', percent: 60 }));
    controller.cancel();
    expect(controller.open.value).toBe(true);
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(progress.unsubscribe).toHaveBeenCalledTimes(1);
    expect(cancelDecalImport).toHaveBeenCalledTimes(1);
    expect(JSON.stringify((cancelDecalImport.mock.calls[0] as unknown[])[0])).toBe(
      JSON.stringify(['/packs/Ground02.json', '/packs/Other.json']),
    );
    progress.emitIgnoringUnsubscribe({ jsonPath: '/packs/Ground02.json', percent: 99 });
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    resolveImport({ decalIds: ['decal-ground02'] });
    await importing;
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(refreshLibrary).toHaveBeenCalledTimes(0);
    expect(refreshDecalLibrary).toHaveBeenCalledTimes(0);
    expect(importFiles).toHaveBeenCalledTimes(0);
    expect(controller.importing.value).toBe(false);
  });

  it('(c3) cancel during conversion swallows a late rejection without an error status', async () => {
    let rejectImport: (reason: unknown) => void = () => undefined;
    const importDecalPacks = vi.fn(
      () => new Promise<{ decalIds: string[] }>((_resolve, reject) => {
        rejectImport = reject;
      }),
    );
    const cancelDecalImport = vi.fn(async (_paths: readonly string[]): Promise<void> => undefined);
    const progress = progressPort();
    const refreshLibrary = vi.fn(async (): Promise<MceImageRef[]> => []);
    const controller = renderConversionPicker(
      conversionPorts([], {
        openDialog: vi.fn(async () => ['/packs/Broken.json']),
        importDecalPacks,
        cancelDecalImport,
        subscribeConversionProgress: progress.subscribeConversionProgress,
        refreshLibrary,
      }),
      'reference',
    );
    await controller.openPicker();
    const importing = controller.importImages();
    await Promise.resolve();
    await Promise.resolve();
    expect(statusOf(controller).kind).toBe('converting');
    controller.cancel();
    expect(JSON.stringify((cancelDecalImport.mock.calls[0] as unknown[])[0])).toBe(JSON.stringify(['/packs/Broken.json']));
    rejectImport(new Error('cancelled'));
    await importing;
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    expect(controller.open.value).toBe(true);
    expect(progress.unsubscribe).toHaveBeenCalledTimes(1);
    expect(refreshLibrary).toHaveBeenCalledTimes(0);
  });

  it('(c4) cancel while idle closes the picker as before', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const controller = renderConversionPicker(conversionPorts(refs), 'reference');
    await controller.openPicker();
    controller.toggleSelect('decal-ground02');
    controller.cancel();
    expect(controller.open.value).toBe(false);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
  });

  it('(c5) a re-run skip returning the existing decal id still auto-selects that id', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const controller = renderConversionPicker(
      conversionPorts(refs, {
        openDialog: vi.fn(async () => ['/packs/Ground02.json']),
        importDecalPacks: vi.fn(async () => ({ decalIds: ['decal-ground02'] })),
        refreshDecalLibrary: vi.fn(async () => refs),
      }),
      'reference',
    );
    await controller.openPicker();
    await controller.importImages();
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['decal-ground02']));
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    expect(JSON.stringify(controller.decalRefs?.value ?? null)).toBe(JSON.stringify(refs));
  });

  it('(c6) a total conversion failure surfaces the joined named error, selects nothing and unsubscribes', async () => {
    const namedError = "/packs/Broken.json: decal_sets[]: missing key 'maps'.";
    const progress = progressPort();
    const importFiles = vi.fn(async (): Promise<void> => undefined);
    const controller = renderConversionPicker(
      conversionPorts([], {
        openDialog: vi.fn(async () => ['/packs/Broken.json']),
        importDecalPacks: vi.fn(async () => {
          throw new Error(namedError);
        }),
        subscribeConversionProgress: progress.subscribeConversionProgress,
        importFiles,
      }),
      'reference',
    );
    await controller.openPicker();
    await controller.importImages();
    const status = statusOf(controller);
    expect(status.kind).toBe('error');
    expect(status.message).toBe(`Error: ${namedError}`);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(progress.unsubscribe).toHaveBeenCalledTimes(1);
    expect(controller.importing.value).toBe(false);
    expect(importFiles).toHaveBeenCalledTimes(0);
    progress.emitIgnoringUnsubscribe({ jsonPath: '/packs/Broken.json', percent: 50 });
    expect(statusOf(controller).kind).toBe('error');
  });

  it('(c7) a partial multi-pack result auto-selects the first decal id, refreshes the listing and settles idle', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp'), decalRef('decal-rock03', 'Rock03_diffuse.webp')];
    const progress = progressPort();
    const refreshDecalLibrary = vi.fn(async (): Promise<MceLibraryImageRef[]> => refs);
    const controller = renderConversionPicker(
      conversionPorts(refs, {
        openDialog: vi.fn(async () => ['/packs/Ground02.json', '/packs/Rock03.json']),
        importDecalPacks: vi.fn(async () => ({ decalIds: ['decal-ground02', 'decal-rock03'] })),
        subscribeConversionProgress: progress.subscribeConversionProgress,
        refreshDecalLibrary,
      }),
      'reference',
    );
    await controller.openPicker();
    await controller.importImages();
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['decal-ground02']));
    expect(JSON.stringify(controller.decalRefs?.value ?? null)).toBe(JSON.stringify(refs));
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    expect(refreshDecalLibrary).toHaveBeenCalledTimes(1);
    expect(progress.unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('(c8) the reference decal listing carries exactly one entry per converted decal ref', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp'), decalRef('decal-rock03', 'Rock03_diffuse.webp')];
    const controller = renderConversionPicker(conversionPorts(refs), 'reference');
    await controller.openPicker();
    expect((controller.decalRefs?.value ?? []).length).toBe(refs.length);
    expect(JSON.stringify((controller.decalRefs?.value ?? []).map((ref) => ref.id))).toBe(
      JSON.stringify(['decal-ground02', 'decal-rock03']),
    );
  });

  it('(c9) the view renders an inline progressbar bound to the converting percent while the grid stays visible', () => {
    const code = source();
    const required = [
      "kind: 'converting'",
      'role="progressbar"',
      'aria-label="Decal conversion progress"',
      'aria-valuemin={0}',
      'aria-valuemax={100}',
      'aria-valuenow={props.status.percent}',
      'style={{ width: `${props.status.percent}%` }}',
      'physics-paint-background-picker-progress-track',
      'onClick={props.onCancel}',
    ];
    const missing = required.filter((needle) => !code.includes(needle));
    if (missing.length > 0) {
      throw new Error(`view source missing conversion progress markers: ${missing.join(' | ')}`);
    }
    if (code.includes("if (props.status.kind === 'converting') return")) {
      throw new Error('view source returns early for converting status');
    }
    const cssPath = resolve(dirname(fileURLToPath(import.meta.url)), '../physicsPaintStudio.css');
    const css = readFileSync(cssPath, 'utf8');
    const selectors = [
      '.physics-paint-background-picker-progress {',
      '.physics-paint-background-picker-progress-track {',
      '.physics-paint-background-picker-progress-fill {',
      '.physics-paint-background-picker-progress-text {',
    ];
    const missingCss = selectors.filter((needle) => !css.includes(needle));
    if (missingCss.length > 0) {
      throw new Error(`picker CSS missing progress selectors: ${missingCss.join(' | ')}`);
    }
    const ruleBody = (selector: string) => {
      const start = css.indexOf(selector);
      if (start < 0) return '';
      const open = css.indexOf('{', start);
      const close = css.indexOf('}', open);
      return open < 0 || close < 0 ? '' : css.slice(open + 1, close);
    };
    const trackRule = ruleBody('.physics-paint-background-picker-progress-track {');
    const fillRule = ruleBody('.physics-paint-background-picker-progress-fill {');
    if (!/height\s*:/.test(trackRule)) {
      throw new Error('picker CSS progress-track rule missing a height declaration');
    }
    if (!fillRule.includes('var(--color-accent, #2d5be3)')) {
      throw new Error('picker CSS progress-fill rule missing the accent token background');
    }
  });

  it('(c10) controller source defines the converting status variant, computed, ports and cancel branch', () => {
    const code = source();
    const required = [
      "| { kind: 'converting'; percent: number }",
      "const converting = useComputed(() => status.value.kind === 'converting');",
      'subscribeConversionProgress?: (listener: (progress: DecalConversionProgress) => void) => () => void;',
      'cancelDecalImport?: (paths: readonly string[], batchId?: number) => Promise<void>;',
      "from '../../../lib/decalConversion'",
      'activeConversion',
      'run.cancelled',
    ];
    const missing = required.filter((needle) => !code.includes(needle));
    if (missing.length > 0) {
      throw new Error(`controller source missing conversion markers: ${missing.join(' | ')}`);
    }
  });

  it('(c11) cancel after a simulated Studio re-render reaches the active run and discards the late conversion', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    let resolveImport: (value: { decalIds: string[] }) => void = () => undefined;
    const importDecalPacks = vi.fn(
      () => new Promise<{ decalIds: string[] }>((resolve) => {
        resolveImport = resolve;
      }),
    );
    const cancelDecalImport = vi.fn(async (_paths: readonly string[]): Promise<void> => undefined);
    const progress = progressPort();
    const importFiles = vi.fn(async (): Promise<void> => undefined);
    const refreshLibrary = vi.fn(async (): Promise<MceImageRef[]> => [image('img-a', 'shot_1.png')]);
    const refreshDecalLibrary = vi.fn(async (): Promise<MceLibraryImageRef[]> => refs);
    const harness = createReferenceHarness(
      conversionPorts(refs, {
        openDialog: vi.fn(async () => ['/packs/Ground02.json', '/packs/Other.json', '/images/shot_1.png']),
        importDecalPacks,
        cancelDecalImport,
        subscribeConversionProgress: progress.subscribeConversionProgress,
        importFiles,
        refreshLibrary,
        refreshDecalLibrary,
      }),
    );
    const controller = harness.render();
    await controller.openPicker();
    const importing = controller.importImages();
    await flushUntil(() => statusOf(controller).kind === 'converting');
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'converting', percent: 0 }));
    const rerendered = harness.render();
    expect(rerendered.status === controller.status).toBe(true);
    rerendered.cancel();
    expect(cancelDecalImport).toHaveBeenCalledTimes(1);
    expect(JSON.stringify((cancelDecalImport.mock.calls[0] as unknown[])[0])).toBe(
      JSON.stringify(['/packs/Ground02.json', '/packs/Other.json']),
    );
    expect(progress.unsubscribe).toHaveBeenCalledTimes(1);
    expect(controller.open.value).toBe(true);
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    expect(controller.importing.value).toBe(false);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    resolveImport({ decalIds: ['decal-ground02'] });
    await importing;
    expect(refreshLibrary).toHaveBeenCalledTimes(0);
    expect(refreshDecalLibrary).toHaveBeenCalledTimes(0);
    expect(importFiles).toHaveBeenCalledTimes(0);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    expect(controller.importing.value).toBe(false);
  });

  it('(c12) cancel during the post-conversion refresh window discards the late refresh without re-issuing cancelDecalImport', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    let resolveRefresh: (value: MceImageRef[]) => void = () => undefined;
    const refreshLibrary = vi.fn(
      () => new Promise<MceImageRef[]>((resolve) => {
        resolveRefresh = resolve;
      }),
    );
    const refreshDecalLibrary = vi.fn(async (): Promise<MceLibraryImageRef[]> => refs);
    const cancelDecalImport = vi.fn(async (_paths: readonly string[]): Promise<void> => undefined);
    const controller = renderConversionPicker(
      conversionPorts(refs, {
        openDialog: vi.fn(async () => ['/packs/Ground02.json']),
        importDecalPacks: vi.fn(async () => ({ decalIds: ['decal-ground02'] })),
        cancelDecalImport,
        refreshLibrary,
        refreshDecalLibrary,
      }),
      'reference',
    );
    await controller.openPicker();
    const importing = controller.importImages();
    await flushUntil(() => refreshLibrary.mock.calls.length > 0);
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'converting', percent: 0 }));
    controller.cancel();
    expect(controller.open.value).toBe(true);
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    expect(controller.importing.value).toBe(false);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(cancelDecalImport).toHaveBeenCalledTimes(0);
    resolveRefresh([image('img-a', 'shot_1.png')]);
    await importing;
    expect(JSON.stringify(controller.images.value)).toBe(JSON.stringify([]));
    expect(refreshDecalLibrary).toHaveBeenCalledTimes(0);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    expect(controller.importing.value).toBe(false);
  });

  it('(c13) cancel clears importing and a stale earlier import resolving later never clears a newer import flag', async () => {
    let resolveFirst: (value: { decalIds: string[] }) => void = () => undefined;
    const importDecalPacks = vi.fn(
      () => new Promise<{ decalIds: string[] }>((resolve) => {
        resolveFirst = resolve;
      }),
    );
    let resolveSecondImport: () => void = () => undefined;
    const importFiles = vi.fn(
      () => new Promise<void>((resolve) => {
        resolveSecondImport = resolve;
      }),
    );
    const refreshLibrary = vi.fn(async (): Promise<MceImageRef[]> => []);
    let dialogCall = 0;
    const openDialog = vi.fn(async () => {
      dialogCall += 1;
      return dialogCall === 1 ? ['/packs/Ground02.json'] : ['/images/shot_2.png'];
    });
    const controller = renderConversionPicker(
      conversionPorts([], {
        openDialog,
        importDecalPacks,
        importFiles,
        refreshLibrary,
      }),
      'reference',
    );
    await controller.openPicker();
    const firstImport = controller.importImages();
    await flushUntil(() => statusOf(controller).kind === 'converting');
    controller.cancel();
    expect(controller.importing.value).toBe(false);
    const secondImport = controller.importImages();
    await flushUntil(() => importFiles.mock.calls.length > 0);
    expect(controller.importing.value).toBe(true);
    resolveFirst({ decalIds: ['decal-ground02'] });
    await firstImport;
    expect(controller.importing.value).toBe(true);
    expect(refreshLibrary).toHaveBeenCalledTimes(0);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
    resolveSecondImport();
    await secondImport;
    expect(controller.importing.value).toBe(false);
  });

  it('(c14) awaits beginDecalConversionBatch with the json paths before converting, stores the batch id and passes it to importDecalPacks', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    let resolveRegistration: (value: number) => void = () => undefined;
    const beginDecalConversionBatch = vi.fn(
      () => new Promise<number>((resolve) => {
        resolveRegistration = resolve;
      }),
    );
    const importDecalPacks = vi.fn(async (_paths: string[], _batchId?: number) => ({ decalIds: ['decal-ground02'] }));
    const refreshDecalLibrary = vi.fn(async (): Promise<MceLibraryImageRef[]> => refs);
    const controller = renderConversionPicker(
      conversionPorts([], {
        openDialog: vi.fn(async () => ['/packs/Ground02.json', '/images/shot_1.png']),
        beginDecalConversionBatch,
        importDecalPacks,
        refreshDecalLibrary,
      }),
      'reference',
    );
    await controller.openPicker();
    const importing = controller.importImages();
    await flushUntil(() => beginDecalConversionBatch.mock.calls.length > 0);
    expect(beginDecalConversionBatch).toHaveBeenCalledTimes(1);
    expect(JSON.stringify((beginDecalConversionBatch.mock.calls[0] as unknown[])[0])).toBe(
      JSON.stringify(['/packs/Ground02.json']),
    );
    expect(statusOf(controller).kind).not.toBe('converting');
    expect(controller.converting?.value).toBe(false);
    expect(importDecalPacks).toHaveBeenCalledTimes(0);
    resolveRegistration(7);
    await flushUntil(() => statusOf(controller).kind === 'converting');
    expect(statusOf(controller).kind).toBe('converting');
    expect(controller.converting?.value).toBe(true);
    expect(importDecalPacks).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(importDecalPacks.mock.calls[0])).toBe(
      JSON.stringify([['/packs/Ground02.json'], 7]),
    );
    await importing;
  });

  it('(c15) a rejected beginDecalConversionBatch falls into the outer catch and shows the error status', async () => {
    const beginDecalConversionBatch = vi.fn(async (): Promise<number> => {
      throw new Error('decal pack: conversion already running in /packs');
    });
    const importDecalPacks = vi.fn(async () => ({ decalIds: [] }));
    const controller = renderConversionPicker(
      conversionPorts([], {
        openDialog: vi.fn(async () => ['/packs/Ground02.json']),
        beginDecalConversionBatch,
        importDecalPacks,
      }),
      'reference',
    );
    await controller.openPicker();
    await controller.importImages();
    const status = statusOf(controller);
    expect(status.kind).toBe('error');
    expect(status.message).toContain('conversion already running');
    expect(beginDecalConversionBatch).toHaveBeenCalledTimes(1);
    expect(importDecalPacks).toHaveBeenCalledTimes(0);
    expect(controller.converting?.value).toBe(false);
    expect(controller.importing.value).toBe(false);
  });

  it('(c16) cancel during the beginDecalConversionBatch await closes the picker, clears importing and finishes the late batch without converting', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    let resolveRegistration: (value: number) => void = () => undefined;
    const beginDecalConversionBatch = vi.fn(
      () => new Promise<number>((resolve) => {
        resolveRegistration = resolve;
      }),
    );
    const finishDecalConversionBatch = vi.fn(async (_batchId: number): Promise<void> => undefined);
    const importDecalPacks = vi.fn(async (_paths: string[], _batchId?: number) => ({ decalIds: ['decal-ground02'] }));
    const progress = progressPort();
    const refreshDecalLibrary = vi.fn(async (): Promise<MceLibraryImageRef[]> => refs);
    const controller = renderConversionPicker(
      conversionPorts(refs, {
        openDialog: vi.fn(async () => ['/packs/Ground02.json']),
        beginDecalConversionBatch,
        finishDecalConversionBatch,
        importDecalPacks,
        subscribeConversionProgress: progress.subscribeConversionProgress,
        refreshDecalLibrary,
      }),
      'reference',
    );
    await controller.openPicker();
    const importing = controller.importImages();
    await flushUntil(() => beginDecalConversionBatch.mock.calls.length > 0);
    expect(controller.importing.value).toBe(true);
    controller.cancel();
    expect(controller.open.value).toBe(false);
    expect(controller.importing.value).toBe(false);
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
    resolveRegistration(11);
    await importing;
    expect(finishDecalConversionBatch).toHaveBeenCalledTimes(1);
    expect(finishDecalConversionBatch).toHaveBeenCalledWith(11);
    expect(importDecalPacks).toHaveBeenCalledTimes(0);
    expect(progress.subscribeConversionProgress).toHaveBeenCalledTimes(0);
    expect(controller.converting?.value).toBe(false);
    expect(controller.open.value).toBe(false);
    expect(controller.importing.value).toBe(false);
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify([]));
  });

  it('(c17) cancel during the openDialog await aborts before registering a decal conversion batch', async () => {
    let resolveDialog: (value: string[] | null) => void = () => undefined;
    const openDialog = vi.fn(
      () => new Promise<string[] | null>((resolve) => {
        resolveDialog = resolve;
      }),
    );
    const beginDecalConversionBatch = vi.fn(async () => 4);
    const importDecalPacks = vi.fn(async () => ({ decalIds: ['decal-ground02'] }));
    const importFiles = vi.fn(async (_paths: string[], _dir: string): Promise<void> => undefined);
    const refreshLibrary = vi.fn(async (): Promise<MceImageRef[]> => []);
    const controller = renderConversionPicker(
      conversionPorts([], {
        openDialog,
        beginDecalConversionBatch,
        importDecalPacks,
        importFiles,
        refreshLibrary,
      }),
      'reference',
    );
    await controller.openPicker();
    const importing = controller.importImages();
    await flushUntil(() => openDialog.mock.calls.length > 0);
    controller.cancel();
    resolveDialog(['/packs/Ground02.json']);
    await importing;
    expect(controller.open.value).toBe(false);
    expect(controller.importing.value).toBe(false);
    expect(beginDecalConversionBatch).toHaveBeenCalledTimes(0);
    expect(importDecalPacks).toHaveBeenCalledTimes(0);
    expect(importFiles).toHaveBeenCalledTimes(0);
    expect(refreshLibrary).toHaveBeenCalledTimes(0);
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
  });

  it('(c18) a converting cancel passes the run batch id to cancelDecalImport', async () => {
    let resolveImport: (value: { decalIds: string[] }) => void = () => undefined;
    const importDecalPacks = vi.fn(
      (_paths: string[], _batchId?: number) =>
        new Promise<{ decalIds: string[] }>((resolve) => {
          resolveImport = resolve;
        }),
    );
    const cancelDecalImport = vi.fn(async (_paths: readonly string[], _batchId?: number): Promise<void> => undefined);
    const progress = progressPort();
    const controller = renderConversionPicker(
      conversionPorts([], {
        openDialog: vi.fn(async () => ['/packs/Ground02.json']),
        beginDecalConversionBatch: vi.fn(async () => 23),
        importDecalPacks,
        cancelDecalImport,
        subscribeConversionProgress: progress.subscribeConversionProgress,
      }),
      'reference',
    );
    await controller.openPicker();
    const importing = controller.importImages();
    await flushUntil(() => statusOf(controller).kind === 'converting');
    expect(JSON.stringify(importDecalPacks.mock.calls[0])).toBe(
      JSON.stringify([['/packs/Ground02.json'], 23]),
    );
    controller.cancel();
    expect(cancelDecalImport).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(cancelDecalImport.mock.calls[0])).toBe(
      JSON.stringify([['/packs/Ground02.json'], 23]),
    );
    resolveImport({ decalIds: [] });
    await importing;
  });
});

/* ----------------------------------------------------------------------------
 * 65-03 Task 3 — reference listing contract: one Diffuse tile per pack, JSON
 * boundary and source facts (D-01, D-12, D-14, D-15, D-17).
 * ------------------------------------------------------------------------- */

describe('BackgroundAssetPickerView reference listing contract (65-03 Task 3)', () => {
  it('(t1) buildGalleryEntries for reference lists image entries then one Diffuse entry per decal ref with the absolute thumbnail URL', () => {
    const images = [image('img-a', 'shot_1.png')];
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp'), decalRef('decal-rock03', 'Rock03_diffuse.webp')];
    const entries = buildGalleryEntries('reference', images, '/proj', refs);
    expect(JSON.stringify(entries)).toBe(
      JSON.stringify([
        { id: 'img-a', name: 'shot_1.png', thumbnailUrl: assetUrl('/proj/thumbs/shot_1.png') },
        {
          id: 'decal-ground02',
          name: 'Ground02_diffuse.webp',
          thumbnailUrl: assetUrl('/decal-library/decal-ground02/maps/decal-ground02_thumbnail.webp'),
        },
        {
          id: 'decal-rock03',
          name: 'Rock03_diffuse.webp',
          thumbnailUrl: assetUrl('/decal-library/decal-rock03/maps/decal-rock03_thumbnail.webp'),
        },
      ]),
    );
  });

  it('(t2) buildGalleryEntries never lists companion map paths as tiles', () => {
    const withMaps = {
      ...decalRef('decal-ground02', 'Ground02_diffuse.webp'),
      maps: {
        albedo: '/decal-library/decal-ground02/maps/decal-ground02_albedo.webp',
        normal: '/decal-library/decal-ground02/maps/decal-ground02_normal.webp',
        roughness: '/decal-library/decal-ground02/maps/decal-ground02_roughness.webp',
      },
    } as MceLibraryImageRef;
    const entries = buildGalleryEntries('reference', [], '/proj', [withMaps]);
    expect(entries.length).toBe(1);
    expect(JSON.stringify(entries.map((entry) => entry.name))).toBe(JSON.stringify(['Ground02_diffuse.webp']));
    expect(JSON.stringify(entries)).not.toContain('albedo');
    expect(JSON.stringify(entries)).not.toContain('normal');
    expect(JSON.stringify(entries)).not.toContain('roughness');
  });

  it('(t3) buildGalleryEntries for kind image keeps the projectDir thumbnail join and ignores decal refs', () => {
    const images = [image('img-a', 'shot_1.png')];
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const entries = buildGalleryEntries('image', images, '/proj', refs);
    expect(entries.length).toBe(1);
    expect(JSON.stringify(entries)).toBe(
      JSON.stringify([
        { id: 'img-a', name: 'shot_1.png', thumbnailUrl: assetUrl('/proj/thumbs/shot_1.png') },
      ]),
    );
  });

  it('(t4) openPicker populates decalRefs only for kind reference', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const reference = renderConversionPicker(conversionPorts(refs), 'reference');
    await reference.openPicker();
    expect(JSON.stringify(reference.decalRefs?.value ?? null)).toBe(JSON.stringify(refs));
    const imageController = renderConversionPicker(conversionPorts(refs), 'image');
    await imageController.openPicker();
    expect(JSON.stringify(imageController.decalRefs?.value ?? null)).toBe(JSON.stringify([]));
  });

  it('(t5) json paths in kind image stay on the legacy importFiles path and never call importDecalPacks', async () => {
    const importFiles = vi.fn(async (): Promise<void> => undefined);
    const importDecalPacks = vi.fn(async (): Promise<{ decalIds: string[] }> => ({ decalIds: ['decal-ground02'] }));
    const controller = renderConversionPicker(
      conversionPorts([], {
        openDialog: vi.fn(async () => ['/packs/Ground02.json', '/proj/assets/shot_1.png']),
        importFiles,
        importDecalPacks,
      }),
      'image',
    );
    await controller.openPicker();
    await controller.importImages();
    expect(importDecalPacks).toHaveBeenCalledTimes(0);
    expect(importFiles).toHaveBeenCalledTimes(1);
    expect(JSON.stringify((importFiles.mock.calls[0] as unknown[])[0])).toBe(
      JSON.stringify(['/packs/Ground02.json', '/proj/assets/shot_1.png']),
    );
    expect(JSON.stringify(controller.status.value)).toBe(JSON.stringify({ kind: 'idle' }));
  });

  it('(t6) a library error clears decalRefs and the status alert renders the named error', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    let libraryOk = true;
    const requestLibrary = vi.fn(async (): Promise<PhysicPaintImageLibraryResult> =>
      libraryOk
        ? { ok: true, images: [], projectDir: '/proj', operationId: 'op-1', decalRefs: [...refs] }
        : { ok: false, images: [], projectDir: '', operationId: 'op-1', error: 'Decal library unavailable.' },
    );
    const controller = renderConversionPicker(conversionPorts(refs, { requestLibrary }), 'reference');
    await controller.openPicker();
    expect(JSON.stringify(controller.decalRefs?.value ?? null)).toBe(JSON.stringify(refs));
    libraryOk = false;
    await controller.openPicker();
    expect(JSON.stringify(controller.decalRefs?.value ?? null)).toBe(JSON.stringify([]));
    expect(JSON.stringify(controller.status.value)).toBe(
      JSON.stringify({ kind: 'error', message: 'Decal library unavailable.' }),
    );
    const code = source();
    const missing = [
      "props.status.kind === 'error' ? props.status.message : null",
      'role="alert"',
      '{error}',
    ].filter((needle) => !code.includes(needle));
    if (missing.length > 0) throw new Error(`view source missing status alert markers: ${missing.join(' | ')}`);
  });

  it('(t7) the view builds gallery entries through buildGalleryEntries and renders tiles from entry.thumbnailUrl', () => {
    const code = source();
    const required = [
      'export function buildGalleryEntries(',
      "buildGalleryEntries(props.kind ?? 'image', props.images, props.projectDir, props.decalRefs ?? [])",
      'thumbnailUrl: assetUrl(ref.thumbnail_path)',
      'src={entry.thumbnailUrl}',
      'title={entry.name}',
    ];
    const missing = required.filter((needle) => !code.includes(needle));
    if (missing.length > 0) throw new Error(`view source missing gallery listing markers: ${missing.join(' | ')}`);
  });
});

describe('BackgroundAssetPickerView surface contract', () => {
  it('is a signal-driven controller with no useState in the new picker code (efx-preact-reactivity)', () => {
    const code = source();
    expect(code).toContain('useSignal');
    expect(code).toContain('useComputed');
    // No useState hook call — the only "useState" occurrences are the
    // explanatory comment and the type import of ReadonlySignal/Signal.
    expect(code).not.toContain('useState(');
  });

  it('renders a full-area region swap with named Confirm/Cancel and an in-picker Import (S2)', () => {
    const code = source();
    expect(code).toContain('role="region"');
    expect(code).toContain('aria-label={title}');
    expect(code).toContain("const title = props.title ?? 'Import background images';");
    expect(code).toContain('physics-paint-background-picker-confirm');
    expect(code).toContain('physics-paint-background-picker-import');
    expect(code).toContain('props.onConfirm(');
    expect(code).toContain('buildConfirmedImageIds(props.images, props.selectedIds, (images) =>');
    expect(code).toContain('sortImagesByOriginalFilename(images, (image) => image.original_filename)');
    expect(code).not.toContain('aria-modal');
    expect(code).not.toContain('role="dialog"');
  });

  it('moves focus to Confirm on open and restores it on close (UI-SPEC)', () => {
    const code = source();
    // Opening the picker focuses the Confirm button (the completion action in
    // the footer); Cancel/Confirm restore focus to the opener.
    expect(code).toContain('confirmButtonRef.current?.focus();');
    expect(code).toContain('ref={confirmButtonRef}');
    expect(code).toContain('returnFocusRef.current.focus();');
    expect(code).not.toContain('importButtonRef');
  });
});

/* ----------------------------------------------------------------------------
 * 67-UAT — the gallery Remove action: select tiles and drop them from the
 * library (imported images / converted decal refs) so an import can be
 * retried. Controller rows + view source markers.
 * ------------------------------------------------------------------------- */

describe('gallery remove (67-UAT)', () => {
  it('removes a selected decal ref through removeLibraryItem(decal) and refreshes both listings', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const removeLibraryItem = vi.fn(async () => ({ ok: true }));
    const refreshLibrary = vi.fn(async () => [] as MceImageRef[]);
    const refreshDecalLibrary = vi.fn(async () => [] as MceLibraryImageRef[]);
    const controller = renderReferencePicker(
      referencePorts(refs, { removeLibraryItem, refreshLibrary, refreshDecalLibrary }),
      'reference',
    );
    await controller.openPicker();
    controller.toggleSelect('decal-ground02');
    await controller.removeSelected();
    expect(removeLibraryItem).toHaveBeenCalledTimes(1);
    expect(removeLibraryItem).toHaveBeenCalledWith('decal', 'decal-ground02');
    expect(JSON.stringify(controller.selectedIds.value)).toBe('[]');
    expect(refreshLibrary).toHaveBeenCalledTimes(1);
    expect(refreshDecalLibrary).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(controller.decalRefs?.value ?? null)).toBe('[]');
    expect(controller.status.value).toEqual({ kind: 'idle' });
  });

  it('removes a selected image through removeLibraryItem(image) and refreshes the image listing only', async () => {
    const images = [image('img-a', 'shot_1.png')];
    const removeLibraryItem = vi.fn(async () => ({ ok: true }));
    const refreshLibrary = vi.fn(async () => [] as MceImageRef[]);
    const controller = renderReferencePicker(
      createPorts({
        requestLibrary: vi.fn(async () => ({ ok: true, images, projectDir: '/proj', operationId: 'op-1' })),
        removeLibraryItem,
        refreshLibrary,
      }),
      'image',
    );
    await controller.openPicker();
    controller.toggleSelect('img-a');
    await controller.removeSelected();
    expect(removeLibraryItem).toHaveBeenCalledWith('image', 'img-a');
    expect(JSON.stringify(controller.images.value)).toBe('[]');
    expect(JSON.stringify(controller.selectedIds.value)).toBe('[]');
    expect(controller.status.value).toEqual({ kind: 'idle' });
  });

  it('fails closed: a failed remove reports the error status and keeps the selection', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const removeLibraryItem = vi.fn(async () => ({ ok: false, error: 'No project directory is open.' }));
    const refreshLibrary = vi.fn(async () => [] as MceImageRef[]);
    const controller = renderReferencePicker(
      referencePorts(refs, { removeLibraryItem, refreshLibrary }),
      'reference',
    );
    await controller.openPicker();
    controller.toggleSelect('decal-ground02');
    await controller.removeSelected();
    expect(controller.status.value).toEqual({ kind: 'error', message: 'No project directory is open.' });
    expect(JSON.stringify(controller.selectedIds.value)).toBe(JSON.stringify(['decal-ground02']));
    expect(refreshLibrary).not.toHaveBeenCalled();
  });

  it('reports Remove is unavailable when the port is absent and audio never removes', async () => {
    const refs = [decalRef('decal-ground02', 'Ground02_diffuse.webp')];
    const noPort = renderReferencePicker(referencePorts(refs), 'reference');
    await noPort.openPicker();
    noPort.toggleSelect('decal-ground02');
    await noPort.removeSelected();
    expect(noPort.status.value).toEqual({ kind: 'error', message: 'Remove is unavailable' });

    const removeLibraryItem = vi.fn(async () => ({ ok: true }));
    const audio = renderReferencePicker(
      referencePorts(refs, {
        requestLibrary: vi.fn(async () => ({
          ok: true,
          images: [],
          projectDir: '/proj',
          operationId: 'op-1',
          audioAssets: [{ id: 'a1', name: 'clip.wav', sourcePath: '/a/clip.wav' }],
        })),
        removeLibraryItem,
      }),
      'audio',
    );
    await audio.openPicker();
    audio.toggleSelect('a1');
    await audio.removeSelected();
    expect(removeLibraryItem).not.toHaveBeenCalled();
  });

  it('the view renders the Remove button (native disabled at zero selection) only outside audio mode', () => {
    const code = source();
    const required = [
      'physics-paint-background-picker-remove',
      'props.onRemove',
      "props.kind !== 'audio' && props.onRemove",
      'props.selectedIds.length === 0 || props.importing || props.removing === true',
    ];
    const missing = required.filter((needle) => !code.includes(needle));
    if (missing.length > 0) throw new Error(`view source missing remove markers: ${missing.join(' | ')}`);
  });
});
