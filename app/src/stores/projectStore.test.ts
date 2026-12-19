import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {describe, it, expect, beforeEach, vi} from 'vitest';
import {effect} from '@preact/signals';
import {projectStore} from './projectStore';
import {audioStore} from './audioStore';
import {sequenceStore} from './sequenceStore';
import {physicPaintStore, resolveReferenceSourceAssetUrls} from './physicPaintStore';
import {getDocument as getEfxPaintDocument} from './efxPaintStore';
import {imageStore} from './imageStore';
import {audioEngine} from '../lib/audioEngine';
import {assetUrl} from '../lib/ipc';
import {createEfxPaintDocument} from '../efx-paint/document/efxPaintDocument';
import type {EfxPaintDocument} from '../efx-paint/document/efxPaintDocument';
import type {EfxPaintLoadedDocument} from '../lib/efxPaintPersistence';
import {applyPhysicPaintImageImportRequest, createPhysicPaintImageImportStatePorts} from '../lib/physicPaintBridge';
import type {AudioTrack} from '../types/audio';
import type {MceDecalSet, RuntimeMceProject} from '../types/project';
import { testWebpBytes } from '../testUtils/testWebpBytes';

// 260918-ovi: spy on the projectCreate IPC wrapper so createProject threading
// is observable. Other ipc exports (assetUrl, configGet*, etc.) keep their real
// implementations so dependent stores load unchanged.
const mockProjectCreate = vi.hoisted(() => vi.fn());
// quick-260921-bjm: spy on the import IPC wrapper so the picker's import leg is
// observable through the REAL imageStore (the manifest's only source).
const mockImportImages = vi.hoisted(() => vi.fn());
vi.mock('../lib/ipc', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/ipc')>();
  return {
    ...actual,
    projectCreate: mockProjectCreate,
    importImages: mockImportImages,
  };
});
// 261009-rko: plugin-fs readFile is the retired main-app audio decode door.
// Spy it so the reopen-loop test can pin the efxasset fetch path instead.
// 261012-d6q: mkdir/copyFile are the retired video copy door — spy them so the
// never-copy pins can prove the save/hydrate chain writes no video bytes.
const mockReadFile = vi.hoisted(() => vi.fn());
const mockMkdir = vi.hoisted(() => vi.fn());
const mockCopyFile = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/plugin-fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tauri-apps/plugin-fs')>();
  return {
    ...actual,
    readFile: mockReadFile,
    mkdir: mockMkdir,
    copyFile: mockCopyFile,
  };
});
// 46-01: runtime state is per-track; tests exercise the document's ACTIVE track.
const TEST_TRACK_ID = 'track-1';

/** Create a minimal AudioTrack for testing */
describe('EFX Paint package save transaction (52.2-07)', () => {
  it('routes Save and Save As through the package save with the project and the package path only', () => {
    const source = readFileSync(fileURLToPath(new URL('./projectStore.ts', import.meta.url)), 'utf8');
    const saveStart = source.indexOf('async saveProject(options?');
    const saveAsStart = source.indexOf('async saveProjectAs(newFilePath');
    const saveSource = source.slice(saveStart, saveAsStart);
    const saveAsSource = source.slice(saveAsStart, source.indexOf('/** Open a project', saveAsStart));

    // Both call sites hand the package root and the write set to the ONE
    // package funnel — the manifest is assembled inside it (D-09).
    expect(saveSource).toContain('await savePackageWithTelemetry(projectDir, documents, branch);');
    expect(saveAsSource).toContain("const manifest = await savePackageWithTelemetry(parentDir, documents, 'manual');");

    // The funnel passes the project and the package path to the package save,
    // plus the package identity and the machine-local cache root. The cache
    // transaction id plan 05 Task 3 left dead is gone from every call site —
    // never forwarded, never a placeholder argument (T-52.2-21).
    const helperStart = source.indexOf('async function savePackageWithTelemetry(');
    const helperSource = source.slice(helperStart, source.indexOf('function buildMceProject', helperStart));
    expect(helperSource).toContain('await savePackage(packageDir, {');
    expect(helperSource).toContain('project: buildMceProject(),');
    expect(helperSource).toContain('documents,');
    expect(helperSource).toContain('projectId: projectId.value,');
    expect(helperSource).not.toContain('cacheTransactionId');
    expect(source).not.toContain('cacheTransactionId');
    // One save path only: no legacy physic-paint persistence remains in projectStore.
    expect(source).not.toContain('savePhysicPaintDataWithProjectWrite');
    expect(source).not.toContain('physic_paint_' + 'outputs' + ': await savePhysicPaintData(');
  });
});

function makeTrack(overrides: Partial<AudioTrack> = {}): AudioTrack {
  return {
    id: 'track-1',
    audioAssetId: 'audio-asset-1',
    name: 'test-audio.wav',
    filePath: '/Users/test/Music/test-audio.wav',
    originalFilename: 'test-audio.wav',
    offsetFrame: 10,
    inFrame: 0,
    outFrame: 100,
    volume: 0.8,
    muted: false,
    fadeInFrames: 5,
    fadeOutFrames: 10,
    fadeInCurve: 'exponential',
    fadeOutCurve: 'linear',
    sampleRate: 44100,
    duration: 4.2,
    channelCount: 2,
    order: 0,
    trackHeight: 44,
    slipOffset: 3,
    totalFramesInFile: 100,
    bpm: null,
    beatOffsetFrames: 0,
    beatMarkers: [],
    showBeatMarkers: false,
    ...overrides,
  };
}

describe('projectStore audio persistence', () => {
  beforeEach(() => {
    audioStore.reset();
    sequenceStore.reset();
    physicPaintStore.reset();
  });

  describe('AUDIO-07: buildMceProject', () => {
    it('includes audio_tracks array in output', () => {
      audioStore.tracks.value = [makeTrack()];
      const project = projectStore.buildMceProject();
      expect(project.audio_tracks).toBeDefined();
      expect(project.audio_tracks!).toHaveLength(1);
    });

    it('maps AudioTrack fields to MceAudioTrack snake_case', () => {
      audioStore.tracks.value = [makeTrack()];
      const project = projectStore.buildMceProject();
      const mat = project.audio_tracks![0];

      expect(mat.id).toBe('track-1');
      expect(mat.name).toBe('test-audio.wav');
      expect(mat.source_path).toBe('/Users/test/Music/test-audio.wav');
      expect(mat.original_filename).toBe('test-audio.wav');
      expect(mat.offset_frame).toBe(10);
      expect(mat.in_frame).toBe(0);
      expect(mat.out_frame).toBe(100);
      expect(mat.volume).toBe(0.8);
      expect(mat.muted).toBe(false);
      expect(mat.fade_in_frames).toBe(5);
      expect(mat.fade_out_frames).toBe(10);
      expect(mat.fade_in_curve).toBe('exponential');
      expect(mat.fade_out_curve).toBe('linear');
      expect(mat.sample_rate).toBe(44100);
      expect(mat.duration).toBe(4.2);
      expect(mat.channel_count).toBe(2);
      expect(mat.order).toBe(0);
      expect(mat.track_height).toBe(44);
      expect(mat.slip_offset).toBe(3);
    });

    it('sets version to 16', () => {
      const project = projectStore.buildMceProject();
      expect(project.version).toBe(16);
    });

    it('outputs empty audio_tracks when none exist', () => {
      const project = projectStore.buildMceProject();
      expect(project.audio_tracks).toEqual([]);
    });

    it('never emits the legacy outputs carrier (v1.0 one save path)', () => {
      sequenceStore.add({
        id: 'seq-1',
        kind: 'fx',
        extrapolation: 'hold',
        name: 'Physics Paint',
        width: 1920,
        height: 1080,
        keyPhotos: [],
        layers: [{
          id: 'active-layer',
          name: 'Active Physics',
          type: 'physic-paint',
          visible: true,
          opacity: 1,
          blendMode: 'normal',
          transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, cropTop: 0, cropRight: 0, cropBottom: 0, cropLeft: 0 },
          source: { type: 'physic-paint', layerId: 'active-cache' },
        }],
        inFrame: 0,
        outFrame: 24,
      });
      physicPaintStore.setFrame('active-cache', TEST_TRACK_ID, 1, {
        frameIndex: 0,
        appFrame: 1,
        bytes: testWebpBytes('AQID'),
        width: 100,
        height: 50,
      });
      physicPaintStore.setFrame('deleted-cache', TEST_TRACK_ID, 1, {
        frameIndex: 0,
        appFrame: 1,
        bytes: testWebpBytes('BAUG'),
        width: 100,
        height: 50,
      });

      const project = projectStore.buildMceProject();
      expect(('physic_paint_' + 'outputs') in project).toBe(false);
    });
  });

  describe('AUDIO-07: hydrateFromMce', () => {
    function makeMinimalMceProject(overrides: Partial<RuntimeMceProject> = {}): RuntimeMceProject {
      return {
        version: 8,
        name: 'Test Project',
        fps: 24,
        width: 1920,
        height: 1080,
        created_at: '2026-01-01',
        modified_at: '2026-01-01',
        sequences: [],
        images: [],
        ...overrides,
      };
    }

    it('restores audio tracks from project.audio_tracks', () => {
      const project = makeMinimalMceProject({
        audio_tracks: [{
          id: 'a1',
          name: 'music.mp3',
          source_path: '/Users/test/Music/music.mp3',
          original_filename: 'music.mp3',
          offset_frame: 5,
          in_frame: 0,
          out_frame: 200,
          volume: 0.7,
          muted: true,
          fade_in_frames: 10,
          fade_out_frames: 20,
          fade_in_curve: 'logarithmic',
          fade_out_curve: 'exponential',
          sample_rate: 48000,
          duration: 8.3,
          channel_count: 1,
          order: 0,
          track_height: 60,
          slip_offset: -2,
          total_frames_in_file: 200,
        }],
      });

      projectStore.hydrateFromMce(project, '/test/project');

      const tracks = audioStore.tracks.value;
      expect(tracks).toHaveLength(1);
      expect(tracks[0].id).toBe('a1');
      expect(tracks[0].name).toBe('music.mp3');
      expect(tracks[0].filePath).toBe('/Users/test/Music/music.mp3');
      expect(tracks[0].volume).toBe(0.7);
      expect(tracks[0].muted).toBe(true);
      expect(tracks[0].fadeInCurve).toBe('logarithmic');
      expect(tracks[0].trackHeight).toBe(60);
      expect(tracks[0].slipOffset).toBe(-2);
    });

    it('handles v7 projects with no audio_tracks (defaults to empty)', () => {
      const project = makeMinimalMceProject({version: 7});
      // Explicitly remove audio_tracks to simulate v7
      delete (project as unknown as Record<string, unknown>).audio_tracks;

      projectStore.hydrateFromMce(project, '/test/project');

      expect(audioStore.tracks.value).toHaveLength(0);
    });

    it('sorts tracks by order field', () => {
      const project = makeMinimalMceProject({
        audio_tracks: [
          {
            id: 'b', name: 'second.wav', source_path: '/Users/test/Music/second.wav',
            original_filename: 'second.wav', offset_frame: 0, in_frame: 0,
            out_frame: 50, volume: 1, muted: false, fade_in_frames: 0,
            fade_out_frames: 0, fade_in_curve: 'exponential',
            fade_out_curve: 'exponential', sample_rate: 44100, duration: 2,
            channel_count: 2, order: 1, track_height: 44, slip_offset: 0, total_frames_in_file: 50,
          },
          {
            id: 'a', name: 'first.wav', source_path: '/Users/test/Music/first.wav',
            original_filename: 'first.wav', offset_frame: 0, in_frame: 0,
            out_frame: 50, volume: 1, muted: false, fade_in_frames: 0,
            fade_out_frames: 0, fade_in_curve: 'exponential',
            fade_out_curve: 'exponential', sample_rate: 44100, duration: 2,
            channel_count: 2, order: 0, track_height: 44, slip_offset: 0, total_frames_in_file: 50,
          },
        ],
      });

      projectStore.hydrateFromMce(project, '/test/project');

      const tracks = audioStore.tracks.value;
      expect(tracks).toHaveLength(2);
      expect(tracks[0].id).toBe('a');  // order 0 first
      expect(tracks[1].id).toBe('b');  // order 1 second
    });
  });
});

// ---------------------------------------------------------------------------
// 261009-rko: source_path format law — clean-break keys, verbatim reopen,
// efxasset decode. Main-app audio is a disk reference; the manifest carries the
// absolute on-disk path verbatim as `source_path` (retired `relative_path`).
// ---------------------------------------------------------------------------
describe('261009-rko source_path format law', () => {
  beforeEach(() => {
    audioStore.reset();
    sequenceStore.reset();
    physicPaintStore.reset();
    imageStore.reset();
    mockReadFile.mockReset();
  });

  function makeMinimalMceProject(overrides: Partial<RuntimeMceProject> = {}): RuntimeMceProject {
    return {
      version: 16,
      name: 'Test Project',
      fps: 24,
      width: 1920,
      height: 1080,
      created_at: '2026-01-01',
      modified_at: '2026-01-01',
      sequences: [],
      images: [],
      ...overrides,
    };
  }

  function makeSourcePathMember(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      id: 'a1',
      name: 'take.wav',
      source_path: '/Users/test/Music/take.wav',
      original_filename: 'take.wav',
      offset_frame: 0,
      in_frame: 0,
      out_frame: 100,
      volume: 1,
      muted: false,
      fade_in_frames: 0,
      fade_out_frames: 0,
      fade_in_curve: 'exponential',
      fade_out_curve: 'exponential',
      sample_rate: 44100,
      duration: 4.2,
      channel_count: 2,
      order: 0,
      track_height: 44,
      slip_offset: 0,
      total_frames_in_file: 100,
      ...overrides,
    };
  }

  it('buildMceProject emits source_path equal to track.filePath and asset.path verbatim', () => {
    const track = makeTrack({filePath: '/Users/test/Music/take.wav'});
    audioStore.tracks.value = [track];
    imageStore.addAudioAsset({id: 'audio-asset-1', name: 'take.wav', path: '/Users/test/Music/take.wav'});

    const project = projectStore.buildMceProject();
    const mat = project.audio_tracks![0] as unknown as Record<string, unknown>;
    const asset = project.audio_assets![0] as unknown as Record<string, unknown>;

    expect(mat.source_path).toBe('/Users/test/Music/take.wav');
    expect(asset.source_path).toBe('/Users/test/Music/take.wav');

    const tracksJson = JSON.stringify(project.audio_tracks);
    const assetsJson = JSON.stringify(project.audio_assets);
    expect(tracksJson).toContain('source_path');
    expect(assetsJson).toContain('source_path');
    expect(tracksJson).not.toContain('relative_path');
    expect(assetsJson).not.toContain('relative_path');
  });

  it('hydrateFromMce resolves track.filePath verbatim from source_path with no projectRoot join', () => {
    const project = makeMinimalMceProject({
      audio_tracks: [makeSourcePathMember()] as never,
    });

    projectStore.hydrateFromMce(project, '/test/project');

    const tracks = audioStore.tracks.value;
    expect(tracks).toHaveLength(1);
    expect(tracks[0].filePath).toBe('/Users/test/Music/take.wav');
    expect((tracks[0] as unknown as Record<string, unknown>).relativePath).toBeUndefined();
    expect(imageStore.audioAssets.value[0]?.path).toBe('/Users/test/Music/take.wav');
  });

  it('loadFromMceAudioAssets resolves asset.path verbatim from source_path', () => {
    imageStore.loadFromMceAudioAssets([
      {id: 'a1', name: 'take.wav', source_path: '/Users/test/Music/take.wav'} as never,
    ]);

    expect(imageStore.audioAssets.value).toHaveLength(1);
    expect(imageStore.audioAssets.value[0].path).toBe('/Users/test/Music/take.wav');
  });

  it('loadFromMceAudioAssets throws on a member carrying relative_path', () => {
    expect(() =>
      imageStore.loadFromMceAudioAssets([
        {id: 'a1', name: 'take.wav', relative_path: 'audio/take.wav'} as never,
      ]),
    ).toThrow(/relative_path/);
  });

  it('reopen-loop decode reads through fetch(assetUrl(track.filePath)) and never plugin-fs readFile', async () => {
    const fetchSpy = vi.fn(async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    }));
    vi.stubGlobal('fetch', fetchSpy);
    const decodeSpy = vi.spyOn(audioEngine, 'decode').mockResolvedValue({
      sampleRate: 44100,
      duration: 4.2,
      numberOfChannels: 2,
    } as unknown as AudioBuffer);

    const project = makeMinimalMceProject({
      audio_tracks: [makeSourcePathMember()] as never,
    });
    projectStore.hydrateFromMce(project, '/test/project');

    await vi.waitFor(() => {
      expect(decodeSpy).toHaveBeenCalled();
    });

    const calledUrl = String((fetchSpy.mock.calls[0] as unknown as [unknown])[0]);
    expect(calledUrl).toContain('efxasset://');
    expect(calledUrl).toContain('/Users/test/Music/take.wav');
    expect(mockReadFile).not.toHaveBeenCalled();

    decodeSpy.mockRestore();
    vi.unstubAllGlobals();
  });
});

// ---------------------------------------------------------------------------
// 261012-d6q: video disk-reference law — the `video_assets` manifest member
// round-trips byte-for-byte, BOTH load doors refuse the retired relative
// forms, migration never rewrites a video disk reference, and the
// build/hydrate chain performs no plugin-fs write (VID-01/VID-02/VID-03).
// ---------------------------------------------------------------------------
describe('261012-d6q video disk-reference law', () => {
  beforeEach(() => {
    audioStore.reset();
    sequenceStore.reset();
    physicPaintStore.reset();
    imageStore.reset();
    mockReadFile.mockReset();
    mockMkdir.mockReset();
    mockCopyFile.mockReset();
  });

  function makeMinimalMceProject(overrides: Record<string, unknown> = {}): RuntimeMceProject {
    return {
      version: 16,
      name: 'Test Project',
      fps: 24,
      width: 1920,
      height: 1080,
      created_at: '2026-01-01',
      modified_at: '2026-01-01',
      sequences: [],
      images: [],
      ...overrides,
    } as unknown as RuntimeMceProject;
  }

  /** One content sequence carrying a single video layer (manifest shape). */
  function makeVideoSequence(videoPath: string) {
    return {
      id: 'seq-video',
      name: 'Video Seq',
      fps: 24,
      width: 1920,
      height: 1080,
      order: 0,
      key_photos: [],
      layers: [
        {
          id: 'l1',
          name: 'Clip',
          type: 'video',
          visible: true,
          opacity: 1,
          blend_mode: 'normal',
          transform: {
            x: 0, y: 0, scale_x: 1, scale_y: 1, rotation: 0,
            crop_top: 0, crop_right: 0, crop_bottom: 0, crop_left: 0,
          },
          source: {type: 'video', video_asset_id: 'v1', video_path: videoPath},
          is_base: false,
          order: 0,
          keyframes: [],
        },
      ],
    };
  }

  it('emit-verbatim: buildMceProject carries video_assets[0].source_path byte-equal with no relative_path key', () => {
    imageStore.addVideoAsset({id: 'v1', name: 'clip.mp4', path: '/Users/test/Movies/clip.mp4'});

    const project = projectStore.buildMceProject();
    const assets = (project as unknown as {video_assets?: Array<Record<string, unknown>>}).video_assets;

    expect(assets).toBeDefined();
    expect(assets![0].source_path).toBe('/Users/test/Movies/clip.mp4');
    const json = JSON.stringify(assets);
    expect(json).toContain('source_path');
    expect(json).not.toContain('relative_path');
  });

  it('hydrate-verbatim: hydrateFromMce restores a gallery video row from video_assets with no projectRoot join', () => {
    const project = makeMinimalMceProject({
      video_assets: [{id: 'v1', name: 'clip.mp4', source_path: '/Users/test/Movies/clip.mp4'}],
    });

    projectStore.hydrateFromMce(project, '/test/project');

    expect(imageStore.videoAssets.value).toHaveLength(1);
    expect(imageStore.videoAssets.value[0].path).toBe('/Users/test/Movies/clip.mp4');
  });

  it('refusal A: loadFromMceVideoAssets throws for a relative_path member and for a missing source_path', () => {
    const store = imageStore as unknown as {
      loadFromMceVideoAssets?: (refs: readonly unknown[]) => void;
    };
    expect(() =>
      store.loadFromMceVideoAssets!([
        {id: 'v1', name: 'clip.mp4', relative_path: 'videos/clip.mp4'},
      ]),
    ).toThrow(/relative_path/);
    expect(() =>
      store.loadFromMceVideoAssets!([{id: 'v1', name: 'clip.mp4'}]),
    ).toThrow(/source_path/);
  });

  it('refusal B: hydrateFromMce THROWS on a video layer whose source video_path is relative', () => {
    const project = makeMinimalMceProject({
      sequences: [makeVideoSequence('videos/clip.mp4')],
    });

    expect(() => projectStore.hydrateFromMce(project, '/test/project')).toThrow(/video_path/);
  });

  it('reader unit: readMceVideoAssetSourcePath enforces the video_assets[] load door', async () => {
    const readers = (await import('../lib/mceAudioSourcePath')) as unknown as {
      readMceVideoAssetSourcePath?: (record: unknown, label: string) => string;
    };
    expect(typeof readers.readMceVideoAssetSourcePath).toBe('function');
    const read = readers.readMceVideoAssetSourcePath!;
    expect(
      read({id: 'v1', name: 'clip.mp4', source_path: '/Users/test/Movies/clip.mp4'}, 'video_assets[]'),
    ).toBe('/Users/test/Movies/clip.mp4');
    expect(() =>
      read({id: 'v1', name: 'clip.mp4', relative_path: 'videos/clip.mp4'}, 'video_assets[]'),
    ).toThrow(/relative_path/);
    expect(() => read({id: 'v1', name: 'clip.mp4'}, 'video_assets[]')).toThrow(/source_path/);
  });

  it('reader unit: readMceVideoLayerPath returns absolute paths verbatim, empty for absent, and throws on the retired relative form', async () => {
    const readers = (await import('../lib/mceAudioSourcePath')) as unknown as {
      readMceVideoLayerPath?: (record: unknown, label: string) => string;
    };
    expect(typeof readers.readMceVideoLayerPath).toBe('function');
    const read = readers.readMceVideoLayerPath!;
    expect(read({type: 'video', video_path: '/Users/test/Movies/clip.mp4'}, 'video layer source')).toBe(
      '/Users/test/Movies/clip.mp4',
    );
    expect(read({type: 'video'}, 'video layer source')).toBe('');
    expect(read({type: 'video', video_path: ''}, 'video layer source')).toBe('');
    expect(() => read({type: 'video', video_path: 'videos/clip.mp4'}, 'video layer source')).toThrow(
      /video_path/,
    );
    expect(() =>
      read({type: 'video', relative_path: 'videos/clip.mp4'}, 'video layer source'),
    ).toThrow(/relative_path/);
  });

  it('no-remap: updateProjectPaths leaves a video disk reference byte-identical', () => {
    imageStore.addVideoAsset({id: 'v1', name: 'clip.mp4', path: '/Users/test/Movies/clip.mp4'});

    imageStore.updateProjectPaths('/Users/test/Movies', '/Users/other');

    expect(imageStore.videoAssets.value).toHaveLength(1);
    expect(imageStore.videoAssets.value[0].path).toBe('/Users/test/Movies/clip.mp4');
  });

  it('dedupe pin: a video_assets row and a layer sharing id v1 hydrate to EXACTLY ONE gallery row', () => {
    const project = makeMinimalMceProject({
      video_assets: [{id: 'v1', name: 'clip.mp4', source_path: '/Users/test/Movies/clip.mp4'}],
      sequences: [makeVideoSequence('/Users/test/Movies/clip.mp4')],
    });

    projectStore.hydrateFromMce(project, '/test/project');

    expect(imageStore.videoAssets.value).toHaveLength(1);
    expect(imageStore.videoAssets.value[0].path).toBe('/Users/test/Movies/clip.mp4');
  });

  it('never-called pin: buildMceProject and hydrateFromMce invoke neither plugin-fs mkdir nor copyFile', () => {
    imageStore.addVideoAsset({id: 'v1', name: 'clip.mp4', path: '/Users/test/Movies/clip.mp4'});
    mockMkdir.mockReset();
    mockCopyFile.mockReset();

    projectStore.buildMceProject();
    const project = makeMinimalMceProject({
      video_assets: [{id: 'v1', name: 'clip.mp4', source_path: '/Users/test/Movies/clip.mp4'}],
    });
    projectStore.hydrateFromMce(project, '/test/project');

    expect(mockMkdir).not.toHaveBeenCalled();
    expect(mockCopyFile).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// 65-06: decal_sets manifest emit, hydrate and store mapper pair (D-13/D-15,
// T-65-26) — absolute paths round-trip byte-equal, malformed entries fail
// closed through readMceDecalSets before any write, and project moves never
// rewrite decal paths.
// ---------------------------------------------------------------------------
describe('65-06 decal_sets manifest emit, hydrate and store mapper pair (D-13/D-15)', () => {
  beforeEach(() => {
    audioStore.reset();
    sequenceStore.reset();
    physicPaintStore.reset();
    imageStore.reset();
  });

  function makeMinimalMceProject(overrides: Record<string, unknown> = {}): RuntimeMceProject {
    return {
      version: 16,
      name: 'Test Project',
      fps: 24,
      width: 1920,
      height: 1080,
      created_at: '2026-01-01',
      modified_at: '2026-01-01',
      sequences: [],
      images: [],
      ...overrides,
    } as unknown as RuntimeMceProject;
  }

  function makeDecalSet(): MceDecalSet {
    const folder = '/Users/test/Decals/Ground02';
    const entry = (name: string, colorSpace: string) => ({
      path: `${folder}/maps/Ground02_${name}.webp`,
      color_space: colorSpace,
    });
    return {
      id: 'decal-ground02',
      name: 'Ground02',
      folder_path: folder,
      maps: {
        diffuse: entry('diffuse', 'sRGB'),
        specular: entry('specular', 'Linear'),
        gloss: entry('gloss', 'Linear'),
        ao: entry('ao', 'Linear'),
        normal: entry('normal', 'Linear'),
        height: entry('height', 'Linear'),
      },
      thumbnail_path: `${folder}/maps/Ground02_thumbnail.webp`,
      width: 2048,
      height: 2048,
    };
  }

  it('emit: buildMceProject carries decal_sets with absolute paths byte-equal and no relative_path key', () => {
    const set = makeDecalSet();
    imageStore.addDecalSet(set);

    const project = projectStore.buildMceProject();
    const emitted = project.decal_sets ?? [];

    expect(Array.isArray(project.decal_sets)).toBe(true);
    expect(JSON.stringify(emitted)).toBe(JSON.stringify([set]));
    expect(JSON.stringify(emitted).includes('relative_path')).toBe(false);
    // T-65-26: emitted rows are fresh copies — mutating the manifest never
    // mutates the live store.
    emitted[0].maps.diffuse.path = '/tampered';
    emitted[0].folder_path = '/tampered';
    expect(imageStore.decalSets.value[0]?.maps.diffuse.path).toBe(set.maps.diffuse.path);
    expect(imageStore.decalSets.value[0]?.folder_path).toBe(set.folder_path);
  });

  it('hydrate: hydrateFromMce restores decal sets from decal_sets with no projectRoot join', () => {
    const set = makeDecalSet();
    const project = makeMinimalMceProject({decal_sets: [set]});

    projectStore.hydrateFromMce(project, '/test/project');

    expect(imageStore.decalSets.value).toHaveLength(1);
    expect(JSON.stringify(imageStore.decalSets.value)).toBe(JSON.stringify([set]));
    expect(imageStore.libraryDecalRefs.value).toHaveLength(1);
    expect(imageStore.libraryDecalRefs.value[0]?.thumbnail_path).toBe(set.thumbnail_path);
    expect(JSON.stringify(imageStore.decalSets.value).includes('/test/project')).toBe(false);
  });

  it('round-trip: buildMceProject decal_sets hydrates back into decalSets and libraryDecalRefs', () => {
    const set = makeDecalSet();
    imageStore.addDecalSet(set);

    const project = projectStore.buildMceProject();
    imageStore.reset();
    projectStore.hydrateFromMce(project, '/test/project');

    expect(JSON.stringify(imageStore.decalSets.value)).toBe(JSON.stringify([set]));
    expect(imageStore.libraryDecalRefs.value[0]?.source_path).toBe(set.maps.diffuse.path);
  });

  it('disk-reference reopen: manifest decal_sets carry byte-equal absolute paths and no image bytes, and the restored reference resolves from the manifest alone', () => {
    const set = makeDecalSet();
    imageStore.addDecalSet(set);
    const layerId = 'layer-decal-ref';
    const referenceDocument: EfxPaintDocument = {
      ...createEfxPaintDocument(layerId),
      photoReference: {
        id: 'photo-ref-decal',
        sourceFrameRefs: [set.id],
        revision: 0,
        visibleInStudio: true,
        opacity: 0.5,
        transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
        transformLocked: true,
        blendMode: 'normal',
        reliefDepth: 1,
        hue: 0,
        saturation: 0,
        contrast: 0,
        exposure: 0,
      },
    };
    const loadedDocuments: Map<string, EfxPaintLoadedDocument> = new Map([
      [layerId, { document: referenceDocument, frames: new Map(), cacheLocations: new Map() }],
    ]);

    const project = projectStore.buildMceProject();
    const manifestJson = JSON.stringify(project);

    // The manifest carries the decal paths byte-equal and the photoReference
    // source refs stay bare ids — never bytes, never a data URL.
    expect(JSON.stringify(project.decal_sets)).toBe(JSON.stringify([set]));
    expect(manifestJson.includes(set.maps.diffuse.path)).toBe(true);
    expect(manifestJson.includes('data:')).toBe(false);
    expect(manifestJson.includes('base64')).toBe(false);
    expect(/\[\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}/.test(manifestJson)).toBe(false);
    expect(JSON.stringify(referenceDocument.photoReference?.sourceFrameRefs)).toBe(JSON.stringify([set.id]));

    // Reopen from the manifest alone: no picker fallback, no projectRoot join.
    imageStore.reset();
    class StubImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      crossOrigin = '';
      set src(_value: string) {
        const onerror = this.onerror;
        queueMicrotask(() => onerror?.());
      }
      remove(): void {}
    }
    vi.stubGlobal('Image', StubImage);
    vi.stubGlobal('document', {
      createElement: () => ({style: {}, remove(): void {}, appendChild(): void {}}),
      body: {appendChild(): void {}},
    });
    try {
      projectStore.hydrateFromMce(project, '/test/project', loadedDocuments);

      expect(JSON.stringify(imageStore.decalSets.value)).toBe(JSON.stringify([set]));
      expect(imageStore.libraryDecalRefs.value[0]?.source_path).toBe(set.maps.diffuse.path);
      expect(imageStore.libraryDecalRefs.value[0]?.thumbnail_path).toBe(set.thumbnail_path);
      expect(getEfxPaintDocument(layerId)?.photoReference?.sourceFrameRefs).toEqual([set.id]);
      expect(resolveReferenceSourceAssetUrls(set.id)).toEqual([assetUrl(set.maps.diffuse.path)]);

      // Project move: every decal absolute path stays byte-equal.
      imageStore.updateProjectPaths('/Users/test/Decals', '/Users/other');
      expect(JSON.stringify(imageStore.decalSets.value)).toBe(JSON.stringify([set]));
      expect(imageStore.libraryDecalRefs.value[0]?.source_path).toBe(set.maps.diffuse.path);
      expect(imageStore.libraryDecalRefs.value[0]?.thumbnail_path).toBe(set.thumbnail_path);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('no-remap: updateProjectPaths leaves every decal absolute path untouched', () => {
    const set = makeDecalSet();
    imageStore.addDecalSet(set);

    imageStore.updateProjectPaths('/Users/test/Decals', '/Users/other');

    expect(imageStore.decalSets.value[0]?.folder_path).toBe(set.folder_path);
    expect(JSON.stringify(imageStore.decalSets.value[0])).toBe(JSON.stringify(set));
    expect(imageStore.libraryDecalRefs.value[0]?.source_path).toBe(set.maps.diffuse.path);
    expect(imageStore.libraryDecalRefs.value[0]?.thumbnail_path).toBe(set.thumbnail_path);
  });

  it('mapper pair: loadFromMceDecalSets replaces decalSets and derived libraryDecalRefs; toMceDecalSets returns fresh copies', () => {
    const set = makeDecalSet();
    const store = imageStore as unknown as {
      loadFromMceDecalSets?: (refs: readonly unknown[]) => void;
      toMceDecalSets?: () => MceDecalSet[];
    };
    expect(typeof store.loadFromMceDecalSets).toBe('function');
    expect(typeof store.toMceDecalSets).toBe('function');

    store.loadFromMceDecalSets!([set]);
    expect(JSON.stringify(imageStore.decalSets.value)).toBe(JSON.stringify([set]));
    expect(imageStore.libraryDecalRefs.value).toHaveLength(1);
    expect(imageStore.libraryDecalRefs.value[0]?.source_path).toBe(set.maps.diffuse.path);
    expect(imageStore.libraryDecalRefs.value[0]?.thumbnail_path).toBe(set.thumbnail_path);

    const copy = store.toMceDecalSets!();
    expect(JSON.stringify(copy)).toBe(JSON.stringify([set]));
    copy[0].maps.diffuse.path = '/tampered';
    copy[0].maps.height.color_space = 'tampered';
    copy[0].folder_path = '/tampered';
    expect(imageStore.decalSets.value[0]?.maps.diffuse.path).toBe(set.maps.diffuse.path);
    expect(imageStore.decalSets.value[0]?.maps.height.color_space).toBe('Linear');
    expect(imageStore.decalSets.value[0]?.folder_path).toBe(set.folder_path);
    expect(copy[0] === imageStore.decalSets.value[0]).toBe(false);
    expect(copy[0].maps.diffuse === imageStore.decalSets.value[0]?.maps.diffuse).toBe(false);

    const other = {...makeDecalSet(), id: 'decal-other', name: 'Other'};
    store.loadFromMceDecalSets!([other]);
    expect(imageStore.decalSets.value).toHaveLength(1);
    expect(imageStore.decalSets.value[0]?.id).toBe('decal-other');
  });

  it('fail-closed: loadFromMceDecalSets throws the reader named error and writes nothing on a malformed entry', () => {
    const set = makeDecalSet();
    imageStore.addDecalSet(set);
    const before = JSON.stringify(imageStore.decalSets.value);
    const refsBefore = JSON.stringify(imageStore.libraryDecalRefs.value);
    const store = imageStore as unknown as {
      loadFromMceDecalSets?: (refs: readonly unknown[]) => void;
    };
    expect(typeof store.loadFromMceDecalSets).toBe('function');
    const malformed = {
      ...makeDecalSet(),
      id: 'decal-broken',
      maps: {
        ...makeDecalSet().maps,
        diffuse: {path: 'relative/diffuse.webp', color_space: 'sRGB'},
      },
    };

    expect(() => store.loadFromMceDecalSets!([set, malformed])).toThrow(/decal_sets\[\]/);
    expect(JSON.stringify(imageStore.decalSets.value)).toBe(before);
    expect(JSON.stringify(imageStore.libraryDecalRefs.value)).toBe(refsBefore);
  });

  it('fail-closed: hydrateFromMce throws on a malformed decal_sets entry', () => {
    const malformed = {
      ...makeDecalSet(),
      maps: {
        ...makeDecalSet().maps,
        diffuse: {path: 'relative/diffuse.webp', color_space: 'sRGB'},
      },
    };
    const project = makeMinimalMceProject({decal_sets: [malformed]});

    expect(() => projectStore.hydrateFromMce(project, '/test/project')).toThrow(/decal_sets\[\]/);
  });
});

describe('GL transition persistence (GLT-08)', () => {
  describe('serialization (save)', () => {
    it.todo('serializes glTransition as gl_transition with snake_case fields');
    it.todo('serializes shaderId as shader_id');
    it.todo('serializes params HashMap');
    it.todo('omits gl_transition when sequence has none');
  });

  describe('deserialization (load)', () => {
    it.todo('deserializes gl_transition back to glTransition with camelCase fields');
    it.todo('maps shader_id back to shaderId');
    it.todo('defaults missing curve to ease-in-out');
    it.todo('handles v10 files without gl_transition field (backward compat)');
  });

  describe('version', () => {
    it.todo('saves with version 11');
  });
});

describe('260918-ovi: canvas format threading', () => {
  beforeEach(() => {
    mockProjectCreate.mockReset();
    projectStore.width.value = 1920;
    projectStore.height.value = 1080;
  });

  describe('manifest round-trip (law pins)', () => {
    function makeMinimalMceProject(overrides: Partial<RuntimeMceProject> = {}): RuntimeMceProject {
      return {
        version: 8,
        name: 'Test Project',
        fps: 24,
        width: 1920,
        height: 1080,
        created_at: '2026-01-01',
        modified_at: '2026-01-01',
        sequences: [],
        images: [],
        ...overrides,
      };
    }

    it('buildMceProject round-trips non-default dims', () => {
      projectStore.width.value = 1080;
      projectStore.height.value = 1920;
      const project = projectStore.buildMceProject();
      expect(project.width).toBe(1080);
      expect(project.height).toBe(1920);
    });

    it('hydrateFromMce restores vertical dims', () => {
      const project = makeMinimalMceProject({ width: 1080, height: 1920 });
      projectStore.hydrateFromMce(project, '/test/project');
      expect(projectStore.width.value).toBe(1080);
      expect(projectStore.height.value).toBe(1920);
    });
  });

  describe('createProject threading (260918-ovi)', () => {
    it('createProject threads width/height through IPC and adopts returned dims', async () => {
      mockProjectCreate.mockResolvedValue({
        ok: true,
        data: { width: 1080, height: 1920 },
      });
      await projectStore.createProject('Fresh', 24, '/projects/Fresh.mce', 1080, 1920);
      expect(mockProjectCreate).toHaveBeenCalledWith('Fresh', 24, '/projects/Fresh.mce', 1080, 1920);
      expect(projectStore.width.value).toBe(1080);
      expect(projectStore.height.value).toBe(1920);
    });
  });
});

/**
 * quick-260921-bjm (verdict (b)): the manifest is the ONLY place a picker
 * import becomes durable. `buildMceProject()` reads `imageStore.toMceImages()`
 * (the record the 52.2 package writes) and the reopen path reads
 * `imageStore.loadFromMceImages(project.images, projectRoot)`. This locks the
 * record through that round-trip — the "close Studio, quit, relaunch" half of
 * the reported loss.
 */
describe('quick-260922-al1: the main realm owns the Scripts-panel layer scope', () => {
  const sequence = (layers: { id: string; name: string; kind: 'physic-paint' | 'other' }[]) => ({
    id: 'seq-a',
    kind: 'content' as const,
    name: 'Seq A',
    fps: 24,
    width: 1920,
    height: 1080,
    keyPhotos: [],
    layers: layers.map((entry) => (entry.kind === 'physic-paint'
      ? { id: entry.id, name: entry.name, type: 'physic-paint' as const, visible: true, opacity: 1, blendMode: 'normal' as const, transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, cropTop: 0, cropRight: 0, cropBottom: 0, cropLeft: 0 }, source: { type: 'physic-paint' as const, layerId: entry.id } }
      : { id: entry.id, name: entry.name, type: 'image-sequence' as const, visible: true, opacity: 1, blendMode: 'normal' as const, transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, cropTop: 0, cropRight: 0, cropBottom: 0, cropLeft: 0 }, source: { type: 'image-sequence' as const, imageIds: [] } })),
  });

  beforeEach(() => {
    sequenceStore.sequences.value = [];
    projectStore.setScriptScope('all');
  });

  it('lists every live physic-paint layer in timeline order, deduplicated by layerId, with LIVE names', () => {
    sequenceStore.sequences.value = [sequence([
      { id: 'layer-1', name: 'Character', kind: 'physic-paint' },
      { id: 'layer-2', name: 'Hair', kind: 'physic-paint' },
    ]) as never];

    expect(projectStore.getActivePhysicPaintLayers()).toEqual([
      { id: 'layer-1', name: 'Character' },
      { id: 'layer-2', name: 'Hair' },
    ]);
  });

  it('skips non-physic-paint layers and falls back to the layer id when the name is blank', () => {
    sequenceStore.sequences.value = [sequence([
      { id: 'layer-1', name: 'Key Photos', kind: 'other' },
      { id: 'layer-2', name: '   ', kind: 'physic-paint' },
    ]) as never];

    expect(projectStore.getActivePhysicPaintLayers()).toEqual([{ id: 'layer-2', name: 'layer-2' }]);
  });

  it('deduplicates the same layerId appearing in two sequences, keeping the first occurrence', () => {
    sequenceStore.sequences.value = [
      sequence([{ id: 'layer-1', name: 'Character', kind: 'physic-paint' }]),
      { ...sequence([{ id: 'layer-1', name: 'Duplicate', kind: 'physic-paint' }]), id: 'seq-b' },
    ] as never;

    expect(projectStore.getActivePhysicPaintLayers()).toEqual([{ id: 'layer-1', name: 'Character' }]);
  });

  it('stores a LIVE layer id, and clamps anything else (unknown, dead, malformed) fail-closed to all', () => {
    sequenceStore.sequences.value = [sequence([{ id: 'layer-1', name: 'Character', kind: 'physic-paint' }]) as never];

    projectStore.setScriptScope('layer-1');
    expect(projectStore.scriptScope.value).toBe('layer-1');

    projectStore.setScriptScope('layer-ghost');
    expect(projectStore.scriptScope.value).toBe('all');

    projectStore.setScriptScope('layer-1');
    sequenceStore.sequences.value = [];
    projectStore.setScriptScope('layer-1');
    expect(projectStore.scriptScope.value).toBe('all');
  });

  it('is idempotent — a repeat of the stored value writes nothing (no settable loop)', () => {
    sequenceStore.sequences.value = [sequence([{ id: 'layer-1', name: 'Character', kind: 'physic-paint' }]) as never];

    projectStore.setScriptScope('layer-1');
    const writes: string[] = [];
    const stop = effect(() => { writes.push(projectStore.scriptScope.value); });
    projectStore.setScriptScope('layer-1');
    stop();

    expect(writes).toEqual(['layer-1']);
  });

  it('returns to all on project rotation (open / close / new), not on a mere layer-identity change', () => {
    sequenceStore.sequences.value = [sequence([{ id: 'layer-1', name: 'Character', kind: 'physic-paint' }]) as never];
    projectStore.setScriptScope('layer-1');
    expect(projectStore.scriptScope.value).toBe('layer-1');

    // A layer-identity change is NOT a project rotation: same context, and the
    // layers array simply no longer contains the stored id. The stored value is
    // preserved (the read path degrades it), so switching layers and back keeps
    // the user's filter.
    sequenceStore.sequences.value = [sequence([{ id: 'layer-2', name: 'Hair', kind: 'physic-paint' }]) as never];
    expect(projectStore.scriptScope.value).toBe('layer-1');

    projectStore.closeProject();
    expect(projectStore.scriptScope.value).toBe('all');
  });
});

describe('quick-260921-bjm: an imported image survives the manifest round-trip', () => {
  const PROJECT_DIR = '/projects/persisted-import';
  const importedImage = {
    id: 'asset-persisted',
    original_path: 'shot_1.png',
    project_path: `${PROJECT_DIR}/images/shot_1_ab12cd34.png`,
    thumbnail_path: `${PROJECT_DIR}/images/.thumbs/shot_1_ab12cd34.png`,
    width: 640,
    height: 480,
    format: 'png',
  };
  const importedRef = {
    id: 'asset-persisted',
    original_filename: 'shot_1.png',
    relative_path: 'images/shot_1_ab12cd34.png',
    thumbnail_relative_path: 'images/.thumbs/shot_1_ab12cd34.png',
    width: 640,
    height: 480,
    format: 'png',
  };

  /** Drive the ONE production import path: the main realm's own ports. */
  const runPickerImport = () => applyPhysicPaintImageImportRequest(
    { operationId: 'op-260921-bjm', paths: ['/Users/someone/Pictures/shot_1.png'] },
    createPhysicPaintImageImportStatePorts(),
  );

  beforeEach(() => {
    imageStore.reset();
    mockImportImages.mockReset();
    projectStore.dirPath.value = PROJECT_DIR;
  });

  it('MANIFEST LEG: the picker import lands in buildMceProject().images with PROJECT-RELATIVE paths', async () => {
    mockImportImages.mockResolvedValueOnce({ ok: true, data: { imported: [importedImage], errors: [] } });

    const result = await runPickerImport();

    expect(mockImportImages).toHaveBeenCalledWith(['/Users/someone/Pictures/shot_1.png'], PROJECT_DIR);
    expect(result.ok).toBe(true);
    expect(result.images).toEqual([importedRef]);
    // The record the package writes — relative paths, so the manifest stays
    // portable (52.2 reference-only format, unchanged by this fix).
    expect(projectStore.buildMceProject().images).toEqual([importedRef]);
  });

  it('REOPEN LEG: quit → relaunch reproduces the library from the manifest alone', async () => {
    mockImportImages.mockResolvedValueOnce({ ok: true, data: { imported: [importedImage], errors: [] } });
    await runPickerImport();
    const manifestImages = projectStore.buildMceProject().images;
    expect(manifestImages).toEqual([importedRef]);

    // Quit: the realm's library is gone. Relaunch: the manifest is the only
    // input (projectStore open → imageStore.loadFromMceImages).
    imageStore.reset();
    expect(imageStore.images.value).toEqual([]);
    imageStore.loadFromMceImages(manifestImages, PROJECT_DIR);

    // Same ids, same project-relative paths — the gallery is populated again.
    expect(imageStore.toMceImages(PROJECT_DIR)).toEqual([importedRef]);
    expect(imageStore.getById('asset-persisted')?.project_path).toBe(importedImage.project_path);
  });

  it('CONTROL: an import that could not be performed writes NO record — never a silent no-op dressed as success', async () => {
    mockImportImages.mockResolvedValueOnce({ ok: false, error: 'No space left on device' });

    const result = await runPickerImport();

    expect(result.ok).toBe(false);
    expect(result.error).toBe('Image import failed');
    expect(projectStore.buildMceProject().images).toEqual([]);
  });
});
