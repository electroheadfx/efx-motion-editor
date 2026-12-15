import type {MceAudioTrack} from './audio';
import type { PhysicPaintSavedBrushResponse } from './physicPaint';

/** Legacy type -- used by project_get_default */
export interface ProjectData {
  name: string;
  fps: number;
  width: number;
  height: number;
}

/** Full .mce project file format */
export interface MceProject {
  version: number;
  name: string;
  fps: number;
  width: number;
  height: number;
  created_at: string;
  modified_at: string;
  sequences: MceSequence[];
  images: MceImageRef[];
  /** 52.5 UAT round 4: gallery audio assets (imported, used or not). Without
   *  this the gallery is rebuilt from `audio_tracks` alone and a Studio
   *  document-sound import vanishes on reload. */
  audio_assets?: MceAudioAssetRef[];
  /** 261012-d6q/VID-02: gallery video assets (imported, used or not).
   *  Declared here because serde drops undeclared keys — without this member
   *  every save erases the gallery video rows (same hole class as audio). */
  video_assets?: MceVideoAssetRef[];
  /** Phase 65 D-13: converted Quixel Megascans decal sets (additive root key,
   *  mirrored in Rust `MceProject` — serde drops undeclared keys). Every path
   *  inside is absolute and stays byte-equal (disk-reference law, D-10). */
  decal_sets?: MceDecalSet[];
  audio_tracks?: MceAudioTrack[];  // Optional for backward compat with v7
  /** Motion-blur prefs (N2). MUST be declared in Rust `MceProject` too —
   *  serde drops undeclared keys, so a one-language field resets on reopen. */
  motion_blur?: MceMotionBlur;
  /**
   * v1.0 EFX Paint documents keyed by parent layer id (F1 co-change with Rust).
   *
   * 52.2-07 (D-04): the package format no longer ships layer content inside the
   * project file — each layer now lives in its own `layers/<layerId>.json`
   * sub-file and each raster in `frames/<layerId>/<keyId>.webp`. A pre-52.2
   * project still carries the map on the way in, but plan 08's gate refuses the
   * manifest before this field is read; plan 09's read-back leg then loads
   * layer content from the sub-files and retires this field.
   */
  efx_paint_documents?: Record<string, unknown>;
  /**
   * The package format version (D-04), stamped by `buildPackageManifest` and
   * read by the refusal gate (52.2-08). Absent on a pre-52.2 project — the
   * gate's "older format" reason.
   */
  formatVersion?: number;
  /**
   * The package identity (D-05): a 36-character lower-case UUID carried IN the
   * manifest — never derived from the file path — so the same package keeps the
   * same identity (and therefore the same disposable cache) on another machine.
   */
  projectId?: string;
  /**
   * The layer index (D-04, co-change with Rust): `layerId` → `{ layerFile,
   * documentRevision, compositeRevision }`, built by `buildPackageManifest`.
   * Carried opaquely here — `efxPaintPackage.ts` owns the schema.
   */
  efxPaint?: Record<string, unknown>;
  // quick 261116-inu: the `.mce` no longer carries a brush pack. The machine
  // library owns the textures; an old manifest's `brushPack` key is ignored
  // (serde does not deny unknown fields) and its `brushes/` files stay on
  // disk, untouched.
  /**
   * quick 261202-m70 (design law 13): the project's carried saved
   * brush-response rows. The machine home catalog is the truth; this copy
   * travels with the project so another machine can re-open the document
   * (imported on open — design law 12). Omit-when-empty; declared in Rust
   * `MceProject` too (the dual-language law — serde drops undeclared keys).
   */
  brushResponses?: PhysicPaintSavedBrushResponse[];
}

/** Runtime project shape: identical to the persisted MceProject (v1.0). */
export type RuntimeMceProject = MceProject;

/** Sequence definition within a project file */
export interface MceSequence {
  id: string;
  name: string;
  width: number;
  height: number;
  order: number;
  key_photos: MceKeyPhoto[];
  layers?: MceLayer[];  // Optional for backward compat with v1 files
  kind?: string;       // 'content' | 'fx' (optional for v2/v3 compat, defaults to 'content')
  in_frame?: number;   // FX sequence start frame
  out_frame?: number;  // FX sequence end frame
  /** Per-clip past-source extrapolation ('hold' | 'loop'). Optional on disk;
   *  hydrate maps absent/unknown to 'hold' (D-09 clean break, no legacy-LOOP). */
  extrapolation?: string;
  /** FX sequence visibility (N4). Absent/true = visible, false = hidden.
   *  MUST be emitted by buildMceProject and declared in Rust `MceSequence`
   *  — the dual-language law (261012-d6q): a key either language omits is
   *  silently dropped at the serde boundary. */
  visible?: boolean;
  fade_in?: MceTransition;
  fade_out?: MceTransition;
  cross_dissolve?: MceTransition;
  /** GL shader transition to the next sequence (mutually exclusive with
   *  cross_dissolve). Was emitted untyped via a spread before the field-diff
   *  contract existed. */
  gl_transition?: MceGlTransition;
}

/** Layer definition within a sequence in the .mce file */
export interface MceLayer {
  id: string;
  name: string;
  type: string;  // 'static-image' | 'image-sequence' | 'video'
  visible: boolean;
  opacity: number;
  blend_mode: string;
  transform: MceLayerTransform;
  source: MceLayerSource;
  is_base: boolean;
  order: number;
  blur?: number;  // Per-layer blur radius (0-1), optional for backward compat
  paint_bg_color?: string;  // Per-paint-layer background color (transparent default)
  keyframes?: MceKeyframe[];  // Animation keyframes, optional for backward compat with v5 files
}

export interface MceLayerTransform {
  x: number;
  y: number;
  scale_x: number;
  scale_y: number;
  scale?: number;  // Optional: backward compat for reading v4 files
  rotation: number;
  crop_top: number;
  crop_right: number;
  crop_bottom: number;
  crop_left: number;
}

export interface MceLayerSource {
  type: string;
  // Content layer fields (existing)
  image_id?: string;
  image_ids?: string[];
  // 261012-d6q: the verbatim ABSOLUTE on-disk source path of the referenced
  // video — same disk-reference role as MceAudioTrack.source_path. The retired
  // relative form (e.g. videos/clip.mp4) is refused at the load door.
  video_path?: string;
  video_asset_id?: string;  // Stable asset reference (v9+)
  // Generator common fields
  lock_seed?: boolean;
  seed?: number;
  // Generator-grain
  density?: number;
  size?: number;
  intensity?: number;
  // Generator-particles (count, speed, size_min, size_max)
  count?: number;
  speed?: number;
  size_min?: number;
  size_max?: number;
  // Generator-lines (count, thickness, length_min, length_max)
  thickness?: number;
  length_min?: number;
  length_max?: number;
  // Generator-vignette (size, softness, intensity shared above)
  softness?: number;
  // Adjustment-color-grade
  brightness?: number;
  contrast?: number;
  saturation?: number;
  hue?: number;
  fade?: number;
  tint_color?: string;
  preset?: string;
  fade_blend?: string;
  // Adjustment-blur
  radius?: number;
  // GLSL shaders (generator-glsl / adjustment-glsl)
  shader_id?: string;
  params?: Record<string, number>;
  // Paint and physic-paint layer identity
  layer_id?: string;
}

/** Transition definition within a sequence in the .mce file */
export interface MceTransition {
  type: string;        // 'fade-in' | 'fade-out' | 'cross-dissolve'
  duration: number;    // in frames
  mode: string;        // 'transparency' | 'solid'
  color: string;       // hex color
  curve: string;       // EasingType string
}

/** GL shader transition definition within a sequence */
export interface MceGlTransition {
  shader_id: string;
  params: Record<string, number>;
  duration: number;
  curve: string;
}

/** Motion-blur prefs carried on the project (N2, dual-language law). */
export interface MceMotionBlur {
  enabled: boolean;
  shutter_angle: number;        // 0-360 degrees
  preview_quality: string;       // 'off' | 'low' | 'medium'
  export_sub_frames: number;     // 4, 8, or 16
}

/** Keyframe definition for serialization (snake_case fields) */
export interface MceKeyframe {
  frame: number;
  easing: string;
  values: MceKeyframeValues;
}

/** Keyframe animatable values (snake_case for .mce format) */
export interface MceKeyframeValues {
  opacity: number;
  x: number;
  y: number;
  scale_x: number;
  scale_y: number;
  rotation: number;
  blur: number;
  source_overrides?: Record<string, number>;  // FX layer source property overrides
}

/** Gradient stop in the .mce file format (v13+) */
export interface MceGradientStop {
  color: string;
  position: number;
}

/** Gradient data in the .mce file format (v13+) */
export interface MceGradientData {
  type: string;               // 'linear' | 'radial' | 'conic'
  stops: MceGradientStop[];
  angle?: number;
  center_x?: number;          // snake_case for .mce format consistency
  center_y?: number;
}

/** Key photo within a sequence -- references an image by ID */
export interface MceKeyPhoto {
  id: string;
  image_id: string;
  hold_frames: number;
  order: number;
  solid_color?: string;      // v10+: hex color for solid entries
  is_transparent?: boolean;  // v10+: true for transparent entries
  gradient?: MceGradientData;  // v13+: gradient fill data
}

/** Audio asset reference in the project -- Absolute path to the audio file on disk (disk reference) */
export interface MceAudioAssetRef {
  id: string;
  name: string;
  source_path: string;
}

/** Video asset reference in the project -- absolute on-disk path of the
 *  referenced video (disk reference, 261012-d6q/VID-01: never copied into the
 *  package; the file stays at its origin on disk). */
export interface MceVideoAssetRef {
  id: string;
  name: string;
  source_path: string;
}

/** Image reference in the project -- stores relative paths for portability */
export interface MceImageRef {
  id: string;
  original_filename: string;
  relative_path: string;
  thumbnail_relative_path: string;
  width: number;
  height: number;
  format: string;
}

// ---------------------------------------------------------------------------
// Phase 65 .mce decal-set wire types (D-13 / D-14, dual-language law with Rust).
//
// Every member rides its own line so the field-diff contract parser sees each
// snake_case wire key. Converted decal media stays on disk at absolute paths
// (disk-reference law, D-10); these records only carry path metadata plus
// each JSON row's colorSpace verbatim (D-08, never baked).
// ---------------------------------------------------------------------------

/** One converted decal map file reference: absolute path + colorSpace verbatim. */
export interface MceDecalMapEntry {
  path: string;
  color_space: string;
}

/** The six converted maps of a decal set (Diffuse, Specular, Gloss, AO, Normal, Height). */
export interface MceDecalMaps {
  diffuse: MceDecalMapEntry;
  specular: MceDecalMapEntry;
  gloss: MceDecalMapEntry;
  ao: MceDecalMapEntry;
  normal: MceDecalMapEntry;
  height: MceDecalMapEntry;
}

/** A converted Quixel Megascans decal pack record persisted on the manifest. */
export interface MceDecalSet {
  id: string;
  name: string;
  folder_path: string;
  maps: MceDecalMaps;
  thumbnail_path: string;
  width: number;
  height: number;
}

/** A decal library image reference exposed to consumers (the Diffuse tile). */
export interface MceLibraryImageRef {
  id: string;
  original_filename: string;
  source_path: string;
  thumbnail_path: string;
  width: number;
  height: number;
  format: string;
}

// ---------------------------------------------------------------------------
// Phase 56 .mce field set (DATA-04 / D-27 / F1 co-change with Rust).
//
// Every new field this phase persists joins BOTH declaration surfaces in the
// same change set — serde silently drops an undeclared key on open, so a
// one-language field is lost on every save -> close -> reopen.
//
// These four members document the wire shapes that ride inside the v1.0
// package carriers (`efx_paint_documents` layer sub-files + the durable script
// envelope). Declaring them as Mce* types puts them under the field-diff pin
// so the key set cannot drift between TS and Rust.
// ---------------------------------------------------------------------------

/**
 * Paper display state carried on the document fond (PAPER-03 / D-22).
 * id = the paper library texture id, strength = grain strength [0..1],
 * scale = grain pattern scale. Display-class: a change rotates the change
 * token (PKG-06/BKG-09 lesson) but never rebakes paint pixels (D-21).
 */
export interface McePaperDisplayState {
  id: string;
  strength: number;
  scale: number;
}

/**
 * Phase 64-05 (MED-17): the per-paint-layer-document emboss light — the
 * engine's `LightSettings` wire shape (azimuth, elevation, intensity) under the
 * dual-language field-diff pin. Declaration-class only, exactly like
 * `McePaperDisplayState` above: the light crosses the native Studio handoff
 * nested inside the launch envelope's opaque `document` member, so
 * `PhysicPaintLaunchContext` gains no `light` key and `isPhysicPaintLaunchContext`
 * validates it through `parseEfxPaintDocument` — never a second serialization
 * path.
 */
export interface MceDocumentLight {
  azimuth: number;
  elevation: number;
  intensity: number;
}

/**
 * Phase 64-21 (MED-02): the per-paint-layer-document sheet seed — the engine's
 * own `[0, 1)` paper-grain roll, under the dual-language field-diff pin.
 * Declaration-class only, exactly like `MceDocumentLight` above: the seed
 * crosses the native Studio handoff nested inside the launch envelope's opaque
 * `document` member, so `PhysicPaintLaunchContext` gains no `paperSeed` key and
 * `isPhysicPaintLaunchContext` validates it through `parseEfxPaintDocument` —
 * never a second serialization path. Absent is legal: the reader derives the
 * sheet from the layer id (`derivePaperSeed`), so no project is migrated.
 */
export interface MceDocumentPaperSeed {
  paperSeed?: number;
}

/**
 * Aquarelle per-brush property surface (AQUA-03 / R1.7 / D-08). The 8 numeric
 * multipliers snapshotted onto a stroke at record time; the same flat surface
 * rides every brush-pack snapshot entry.
 */
export interface MceAquarelleBrushProperties {
  tip: number;
  aspect: number;
  rotation: number;
  sizeCurve: number;
  scatter: number;
  capacity: number;
  grain: number;
  wetRound: number;
}

/**
 * Per-engine stroke payload carrier in the shared script envelope (HOST-02 /
 * D-19). The `engine` slot is opaque — the host never inspects it; the engine
 * owns its schema. Mirrors the physic_paint_outputs presence-carrier style on
 * the Rust side (serde_json::Value).
 */
export interface MceEngineStrokePayload {
  engine: Record<string, unknown> | null;
}


/**
 * One anchor of a persisted vector path (VEC-06 / 61-06). Mirrors the AQTL v2
 * anchor block shipped in 61-05: `x` / `y` are document-uv, `kind` is the
 * closed `auto` / `bezier` union, and `in` / `out` carry absolute handle
 * endpoints only for a `bezier` anchor. `width` is the sparse per-anchor width
 * factor (D-10) — absent reads 1, and a uniform stroke stores no width at all.
 * `color` is the explicit per-vertex colour (261111-wd6) in canonical
 * `#rrggbb` — absent inherits the stroke colour, and unlike `width` an
 * explicit colour is always stored.
 *
 * Declaration only: the engine slot stays opaque on the wire, so the host
 * still never parses these keys (`MceEngineStrokePayload.engine` carries them).
 */
export interface MceAquarelleAnchor {
  x: number;
  y: number;
  kind: string;
  in?: { x: number; y: number };
  out?: { x: number; y: number };
  width?: number;
  color?: string;
}

/**
 * The persisted vector-path shape of one stroke (VEC-06 / 61-06): a non-empty
 * anchor list plus an optional curve-evaluation mode (G-20, absent reads
 * `bezier`) and the optional drawn-by-the-vector-pen marker (62-UAT — absent
 * on a hand-painted stroke and on a converted painted path). Mirrors the AQTL
 * v2 field names from 61-05 / 61-30 / 62. The opaqueness law is unchanged —
 * these keys ride inside `MceEngineStrokePayload.engine`, never as host fields.
 */
export interface MceAquarelleVectorPath {
  anchors: MceAquarelleAnchor[];
  curveMode?: string;
  vectorDrawn?: boolean;
}
