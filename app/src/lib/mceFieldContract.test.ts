import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {describe, it, expect} from 'vitest';
import type {MceAquarelleVectorPath, MceEngineStrokePayload} from '../types/project';

/**
 * TS ↔ Rust .mce field-diff contract (261012-d6q dual-language law).
 *
 * `open_project` deserializes through serde, which silently drops any key the
 * Rust struct does not name. So a field TS emits and Rust omits is lost on
 * every save → close → reopen, and a field Rust declares and TS never emits is
 * dead weight (or a TS-side omission). Both directions are bugs.
 *
 * This test parses BOTH declaration surfaces and diffs the wire keys per .mce
 * member. Adding a field to one language only fails here — which is the point.
 *
 * Allowlist carries the one intentional asymmetry, with its reason.
 */

// ---------------------------------------------------------------------------
// Parsers — enough of each language to read field declarations + serde renames
// ---------------------------------------------------------------------------

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

/** structName → (rustFieldName → wireName, i.e. after `#[serde(rename)]`) */
function parseRustStructs(src: string): Map<string, Map<string, string>> {
  const clean = stripComments(src);
  const out = new Map<string, Map<string, string>>();
  const structRe = /pub struct (\w+)\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = structRe.exec(clean)) !== null) {
    const name = m[1];
    const start = m.index + m[0].length;
    let depth = 1;
    let i = start;
    while (i < clean.length && depth > 0) {
      if (clean[i] === '{') depth++;
      else if (clean[i] === '}') depth--;
      i++;
    }
    out.set(name, parseRustFields(clean.slice(start, i - 1)));
  }
  return out;
}

function parseRustFields(body: string): Map<string, string> {
  const fields = new Map<string, string>();
  // Attribute block(s) followed by `pub name:`. Attributes carry the serde rename.
  const fieldRe = /((?:#\[[^\]]*\]\s*)*)pub (\w+)\s*:/g;
  let m: RegExpExecArray | null;
  while ((m = fieldRe.exec(body)) !== null) {
    const attrs = m[1];
    const rustName = m[2];
    const rename = /rename\s*=\s*"([^"]+)"/.exec(attrs);
    fields.set(rustName, rename ? rename[1] : rustName);
  }
  return fields;
}

/** interfaceName → wire field names */
function parseTsInterfaces(src: string): Map<string, Set<string>> {
  const clean = stripComments(src);
  const out = new Map<string, Set<string>>();
  const ifaceRe = /export interface (\w+)\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = ifaceRe.exec(clean)) !== null) {
    const name = m[1];
    const start = m.index + m[0].length;
    let depth = 1;
    let i = start;
    while (i < clean.length && depth > 0) {
      if (clean[i] === '{') depth++;
      else if (clean[i] === '}') depth--;
      i++;
    }
    out.set(name, parseTsFields(clean.slice(start, i - 1)));
  }
  return out;
}

function parseTsFields(body: string): Set<string> {
  const fields = new Set<string>();
  let depth = 0;
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    if (depth === 0) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)\??\s*:/.exec(trimmed);
      if (m) fields.add(m[1]);
    }
    for (const ch of line) {
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
    }
  }
  return fields;
}

// ---------------------------------------------------------------------------
// The two declaration surfaces
// ---------------------------------------------------------------------------

const RUST_SRC = readFileSync(
  fileURLToPath(new URL('../../src-tauri/src/models/project.rs', import.meta.url)),
  'utf8',
);
const TS_SOURCES = [
  readFileSync(fileURLToPath(new URL('../types/project.ts', import.meta.url)), 'utf8'),
  readFileSync(fileURLToPath(new URL('../types/audio.ts', import.meta.url)), 'utf8'),
].join('\n');

/**
 * Intentional one-language fields. Anything else appearing on one side only is
 * a drop-hole and fails this contract.
 *
 * - `MceSequence.fps` (Rust-only): 53.1-01 retired per-sequence fps on the TS
 *   side (project fps is the only timebase). Rust keeps it `#[serde(default)]`
 *   so a pre-53.1 manifest still parses. No TS reader touches it.
 */
const ALLOWED_ONE_LANGUAGE = new Set([
  'MceSequence.fps',
]);

function diffMember(name: string, tsKeys: Set<string>, rustKeys: Set<string>): string[] {
  const problems: string[] = [];
  for (const key of tsKeys) {
    if (!rustKeys.has(key) && !ALLOWED_ONE_LANGUAGE.has(`${name}.${key}`)) {
      problems.push(
        `${name}.${key}: TS declares it but Rust does not — serde drops it on open (emitted-but-not-declared)`,
      );
    }
  }
  for (const key of rustKeys) {
    if (!tsKeys.has(key) && !ALLOWED_ONE_LANGUAGE.has(`${name}.${key}`)) {
      problems.push(
        `${name}.${key}: Rust declares it but TS does not — TS can never emit it (declared-but-not-emitted)`,
      );
    }
  }
  return problems;
}

// Both surfaces are parsed once; every describe block below asserts against the
// same parsed view, so a row added by any phase reads the live source.
const rust = parseRustStructs(RUST_SRC);
const ts = parseTsInterfaces(TS_SOURCES);

/**
 * Assert a named .mce member exists in BOTH languages, carries every listed
 * wire key on both sides, and has no other one-language key.
 */
function expectMemberKeys(name: string, keys: readonly string[]): void {
  expect(ts.has(name), `TS parser missed ${name}`).toBe(true);
  expect(rust.has(name), `Rust parser missed ${name}`).toBe(true);
  const tsKeys = ts.get(name)!;
  const rustKeys = new Set(rust.get(name)!.values());
  for (const key of keys) {
    expect(tsKeys.has(key), `${name}.${key}: TS side is missing the key`).toBe(true);
    expect(rustKeys.has(key), `${name}.${key}: Rust side is missing the key`).toBe(true);
  }
  // And no missing keys on either side for this member (the group must be a
  // complete two-language declaration, not a partial sketch).
  const problems = diffMember(name, tsKeys, rustKeys);
  expect(problems, `${name} field-diff violations:\n${problems.join('\n')}`).toEqual([]);
}

describe('TS ↔ Rust .mce field-diff contract', () => {
  it('parses both declaration surfaces', () => {
    expect(rust.size).toBeGreaterThan(10);
    expect(ts.size).toBeGreaterThan(10);
    // Sanity: the parser really sees the members this contract is about.
    for (const name of ['MceProject', 'MceSequence', 'MceLayerSource', 'MceKeyframeValues']) {
      expect(rust.has(name), `Rust parser missed ${name}`).toBe(true);
      expect(ts.has(name), `TS parser missed ${name}`).toBe(true);
    }
  });

  it('declares the same set of .mce members in both languages', () => {
    const rustMembers = new Set([...rust.keys()].filter((n) => n.startsWith('Mce')));
    const tsMembers = new Set([...ts.keys()].filter((n) => n.startsWith('Mce')));
    const onlyTs = [...tsMembers].filter((n) => !rustMembers.has(n));
    const onlyRust = [...rustMembers].filter((n) => !tsMembers.has(n));
    expect(onlyTs, `TS-only .mce members: ${onlyTs.join(', ')}`).toEqual([]);
    expect(onlyRust, `Rust-only .mce members: ${onlyRust.join(', ')}`).toEqual([]);
  });

  it('agrees on every wire key of every .mce member', () => {
    const problems: string[] = [];
    for (const [name, rustFields] of rust) {
      if (!name.startsWith('Mce')) continue;
      const tsKeys = ts.get(name);
      if (!tsKeys) continue; // covered by the member-set test
      const rustKeys = new Set(rustFields.values());
      problems.push(...diffMember(name, tsKeys, rustKeys));
    }
    expect(problems, `Field-diff contract violations:\n${problems.join('\n')}`).toEqual([]);
  });

  it('catches a field declared in only one language (self-test of the diff)', () => {
    // Proves the comparison is live, not vacuously green.
    const problems = diffMember(
      'MceSelfTest',
      new Set(['both', 'ts_only']),
      new Set(['both', 'rust_only']),
    );
    expect(problems).toHaveLength(2);
    expect(problems.join('\n')).toContain('MceSelfTest.ts_only');
    expect(problems.join('\n')).toContain('MceSelfTest.rust_only');
    // The allowlist really suppresses exactly its entry.
    expect(diffMember('MceSequence', new Set(), new Set(['fps']))).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Phase 56 field set (DATA-04 / D-27 / MOD-04)
//
// Four new .mce field groups join the dual-language law in this phase:
//   1. paper display state on the fond (id, strength, scale) — PAPER-03 / D-22
//   2. aquarelle brush properties (the 8-field per-brush surface) — AQUA-03 / R1.7
//   3. per-engine stroke payload in the envelope (opaque engine slot) — HOST-02
//   4. (retired) the project brush-pack snapshot — quick 261116-inu removed it
//
// Each group is a named Mce* member in BOTH languages. The generic wire-key
// diff above covers key-set equality; these rows pin the member names and the
// exact keys the phase's feature block enumerates, so a rename cannot silently
// drop a group out of the contract.
// ---------------------------------------------------------------------------

describe('Phase 56 .mce field set (DATA-04 / D-27)', () => {
  it('declares paper display state on the fond (id, strength, scale) in both languages', () => {
    // PAPER-03 / D-22: paper id + strength + scale ride the document fond.
    expectMemberKeys('McePaperDisplayState', ['id', 'strength', 'scale']);
  });

  it('declares the aquarelle brush property surface in both languages', () => {
    // AQUA-03 / R1.7 / D-08: the 8 per-brush multipliers.
    expectMemberKeys('MceAquarelleBrushProperties', [
      'tip', 'aspect', 'rotation', 'sizeCurve', 'scatter', 'capacity', 'grain', 'wetRound',
    ]);
  });

  it('declares the per-engine stroke payload carrier (opaque engine slot) in both languages', () => {
    // HOST-02 / D-19: the envelope's per-stroke engine payload slot.
    expectMemberKeys('MceEngineStrokePayload', ['engine']);
  });

  it('declares no brush-pack snapshot member (retired by quick 261116-inu)', () => {
    // The `.mce` brush carrier is gone: no struct in either language.
    expect(ts.has('MceBrushPackSnapshot')).toBe(false);
    expect(rust.has('MceBrushPackSnapshot')).toBe(false);
  });

  it('brushPack is NOT an ALLOWED_ONE_LANGUAGE entry (D-23 two-language by design)', () => {
    for (const entry of ALLOWED_ONE_LANGUAGE) {
      expect(entry.toLowerCase()).not.toContain('brushpack');
      expect(entry.toLowerCase()).not.toContain('brush_pack');
    }
  });
});

// ---------------------------------------------------------------------------
// Phase 61 vector field set (VEC-06 / REL-02)
//
// The vector stroke rides the already-opaque engine slot, so the risk is not
// corruption but SILENT NON-DECLARATION: the payload works today and drops out
// of the dual-language contract the first time the models are regenerated.
// These two rows put the shape under the same pin as every other .mce member.
//
// The key sets mirror the AQTL v2 field names from 61-05 exactly, including
// the `in` / `out` handle pair and the camelCase `curveMode` wire key.
// ---------------------------------------------------------------------------

describe('Phase 61 vector field set (VEC-06 / REL-02)', () => {
  it('declares the vector anchor shape in both languages', () => {
    // VEC-06 / 261111-wd6: x, y, kind, the optional handle pair, the sparse
    // width factor and the optional explicit colour.
    expectMemberKeys('MceAquarelleAnchor', ['x', 'y', 'kind', 'in', 'out', 'width', 'color']);
  });

  it('declares the vector path shape in both languages', () => {
    // VEC-06 / G-20 / 62: the non-empty anchor list, the optional
    // curve-evaluation mode and the optional drawn-provenance marker.
    expectMemberKeys('MceAquarelleVectorPath', ['anchors', 'curveMode', 'vectorDrawn']);
  });

  it('the in-handle wire key is the rename target of a named field, never a raw identifier', () => {
    // REL-02: the contract parser reads `pub <ident>:`; `pub r#in` would be
    // invisible to it, so the declaration must stay `in_` + serde rename.
    expect(RUST_SRC).not.toContain('pub r#in');
    expect(RUST_SRC).toContain('#[serde(rename = "in")]');
    expect(rust.get('MceAquarelleAnchor')!.get('in_')).toBe('in');
  });

  it('did not claim a one-language exception for any vector field', () => {
    // The settled law: a .mce field on one side only is a defect, not an
    // allowlisted exception. The vector shape is two-language by design.
    for (const entry of ALLOWED_ONE_LANGUAGE) {
      expect(entry.toLowerCase()).not.toContain('aquarelleanchor');
      expect(entry.toLowerCase()).not.toContain('aquarellevectorpath');
      expect(entry.toLowerCase()).not.toContain('render');
      expect(entry.toLowerCase()).not.toContain('anchor');
    }
  });
});

// ---------------------------------------------------------------------------
// Phase 61 envelope round trip (REL-02)
//
// The vector fields ride the already-opaque `MceEngineStrokePayload.engine`
// slot, so the envelope risk is not corruption but silent loss: one JSON
// save/load must return the anchor block and the sparse width factor
// untouched, byte for byte. The same round trip also proves the
// slot stayed OPAQUE — an engine key this phase never imagined survives too,
// so no strict schema was introduced alongside the declarations.
//
// This is a pure TypeScript source-and-data test: it reads the Rust file as
// text and round-trips plain data. It never requires the Rust toolchain.
// ---------------------------------------------------------------------------

describe('Phase 61 envelope round trip (REL-02)', () => {
  /** A two-anchor path: one `auto`, one `bezier` with stored handles. */
  const VECTOR_PATH: MceAquarelleVectorPath = {
    anchors: [
      { x: 0.25, y: 0.5, kind: 'auto' },
      {
        x: 0.75,
        y: 0.5,
        kind: 'bezier',
        in: { x: 0.625, y: 0.25 },
        out: { x: 0.875, y: 0.75 },
        width: 1.8,
      },
    ],
  };

  function roundTrip(payload: MceEngineStrokePayload): {
    saved: string;
    reopened: MceEngineStrokePayload;
  } {
    const saved = JSON.stringify(payload);
    return { saved, reopened: JSON.parse(saved) as MceEngineStrokePayload };
  }

  it('carries a vector engine block through save/load deep-equal and byte-identical', () => {
    const payload: MceEngineStrokePayload = { engine: { ...VECTOR_PATH } };
    const { saved, reopened } = roundTrip(payload);

    // Deep equality: both anchors, the stored handle pair and the one sparse
    // width factor survive the envelope untouched.
    expect(reopened).toEqual(payload);
    const engine = reopened.engine as unknown as MceAquarelleVectorPath;
    expect(engine.anchors).toEqual(VECTOR_PATH.anchors);
    // Exactly one width key: the uniform anchor stores nothing (D-10).
    expect(Object.keys(engine.anchors[0]!)).toEqual([
      'x', 'y', 'kind',
    ]);
    // Byte identity: a second serialisation reproduces the saved string.
    expect(JSON.stringify(reopened)).toBe(saved);
  });

  it('carries a curve mode through save/load deep-equal and byte-identical (61-30 G-20)', () => {
    const splinePath: MceAquarelleVectorPath = {
      ...VECTOR_PATH,
      curveMode: 'spline',
    };
    const payload: MceEngineStrokePayload = { engine: { ...splinePath } };
    const { saved, reopened } = roundTrip(payload);

    expect(reopened).toEqual(payload);
    const engine = reopened.engine as unknown as MceAquarelleVectorPath;
    expect(engine.curveMode).toBe('spline');
    expect(engine.anchors).toEqual(VECTOR_PATH.anchors);
    // Byte identity: the key survives a second serialisation.
    expect(JSON.stringify(reopened)).toBe(saved);
    // Absent means Bézier: the pre-phase fixture gained no key.
    expect('curveMode' in VECTOR_PATH).toBe(false);
  });

  it('keeps the engine slot opaque: an unknown engine key round-trips untouched', () => {
    const payload: MceEngineStrokePayload = {
      engine: {
        ...VECTOR_PATH,
        // A key no 61-06 declaration names. Introduced here only to prove the
        // slot accepts it: the declarations are a contract surface, not a
        // parser, so nothing filters the engine object.
        futureEngineKey: { nested: [1, 2, 3], label: 'unknown-by-design' },
      },
    };
    const { saved, reopened } = roundTrip(payload);

    expect(reopened).toEqual(payload);
    expect(JSON.stringify(reopened)).toBe(saved);
    expect(Object.keys(reopened.engine as Record<string, unknown>)).toContain('futureEngineKey');
    expect((reopened.engine as Record<string, unknown>)['futureEngineKey']).toEqual({
      nested: [1, 2, 3],
      label: 'unknown-by-design',
    });
  });

  it('the one-language exception list is unchanged by this plan (literal snapshot)', () => {
    // Snapshot of the pre-plan set, written out literally: adding an entry is
    // now a deliberate edit to this test rather than a silent allowlist.
    const PRE_PLAN_ALLOWED_ONE_LANGUAGE = ['MceSequence.fps'];
    expect(ALLOWED_ONE_LANGUAGE.size).toBe(PRE_PLAN_ALLOWED_ONE_LANGUAGE.length);
    expect([...ALLOWED_ONE_LANGUAGE]).toEqual(PRE_PLAN_ALLOWED_ONE_LANGUAGE);
  });
});

// ---------------------------------------------------------------------------
// Phase 63 brush-tip carrier — RETIRED by quick 261116-inu
//
// The `.mce` no longer carries a brush pack: textures are machine resources in
// `~/.config/efx-motion/brushes/`. serde does not deny unknown fields, so an
// old manifest's `brushPack` key parses and is dropped instead of failing the
// open. What this block pins now is the ABSENCE, so a stray re-declaration in
// either language fails here.
// ---------------------------------------------------------------------------

describe('Phase 63 brush-tip carrier — retired with the project pack (quick 261116-inu)', () => {
  it('declares no .mce root brushPack in either language', () => {
    expectMemberKeys('MceProject', [
      'version', 'name', 'fps', 'width', 'height', 'created_at', 'modified_at',
      'sequences', 'images', 'audio_assets', 'video_assets', 'audio_tracks',
      'motion_blur', 'efx_paint_documents', 'formatVersion', 'projectId', 'efxPaint',
      // quick 261202-m70: the Studio's saved user responses travel in the .mce.
      'brushResponses',
      // Phase 65 D-13: converted Quixel Megascans decal sets ride the manifest.
      'decal_sets',
    ]);
    expect(ts.get('MceProject')!.has('brushPack')).toBe(false);
    expect(rust.get('MceProject')!.has('brush_pack')).toBe(false);
  });

  it('declares no MceBrushPackSnapshot member in either language', () => {
    expect(ts.has('MceBrushPackSnapshot')).toBe(false);
    expect(rust.has('MceBrushPackSnapshot')).toBe(false);
  });

  it('did not claim a one-language exception for the brush carrier', () => {
    expect(ALLOWED_ONE_LANGUAGE.size).toBe(1);
    for (const entry of ALLOWED_ONE_LANGUAGE) {
      expect(entry.toLowerCase()).not.toContain('brush');
      expect(entry.toLowerCase()).not.toContain('asset');
    }
  });
});

// ---------------------------------------------------------------------------
// Phase 64 document light (MED-17)
//
// The per-paint-layer-document emboss light is a declaration-only pin, exactly
// like `McePaperDisplayState`: the two declarations are the contract anchor the
// field-diff reads, not a second serialization path. The light crosses the
// native Studio handoff nested inside the launch envelope's opaque `document`
// member — `PhysicPaintLaunchContext.document` is typed as the document in TS,
// the Rust launch struct carries it as `Option<Value>`, and
// `isPhysicPaintLaunchContext` delegates validation to `parseEfxPaintDocument`.
// The envelope therefore needs no `light` key and neither launch struct needs a
// `light` field; the declaration is two-language by design, so it must never
// join `ALLOWED_ONE_LANGUAGE`.
// ---------------------------------------------------------------------------

describe('Phase 64 document light (MED-17)', () => {
  it('declares the document light shape in both languages', () => {
    // MED-17 / D-08: azimuth, elevation and intensity ride the document.
    expectMemberKeys('MceDocumentLight', ['azimuth', 'elevation', 'intensity']);
  });

  it('did not claim a one-language exception for the document light', () => {
    for (const entry of ALLOWED_ONE_LANGUAGE) {
      expect(entry.toLowerCase()).not.toContain('documentlight');
      expect(entry.toLowerCase()).not.toContain('document_light');
      expect(entry.toLowerCase()).not.toContain('light');
    }
  });
});

// ---------------------------------------------------------------------------
// Phase 64-21 document sheet seed (MED-02)
//
// Same declaration-class treatment as the document light above: the seed rides
// the document, which crosses the native Studio handoff as an opaque `document`
// member, so neither language needs a second serialization path. TS declares
// the camelCase `paperSeed`; Rust declares the same wire key through
// `#[serde(rename = "paperSeed")]` on an `Option<f64>` so an absent key stays
// absent. The generic wire-key diff makes a one-language edit fail here.
// ---------------------------------------------------------------------------

describe('Phase 64-21 document sheet seed (MED-02)', () => {
  it('declares the document sheet seed in both languages', () => {
    // MED-02: the engine's [0,1) paper-grain roll rides the document.
    expectMemberKeys('MceDocumentPaperSeed', ['paperSeed']);
  });

  it('admits no snake_case or lowercased variant of the key in either language', () => {
    // Rename discipline: the wire key is exactly `paperSeed` on both sides —
    // a snake_case variant on either side would be a silent drop-hole.
    expect(ts.get('MceDocumentPaperSeed')!.has('paper_seed')).toBe(false);
    expect(ts.get('MceDocumentPaperSeed')!.has('paperseed')).toBe(false);
    expect([...rust.get('MceDocumentPaperSeed')!.values()]).not.toContain('paper_seed');
    expect([...rust.get('MceDocumentPaperSeed')!.values()]).not.toContain('paperseed');
  });

  it('did not claim a one-language exception for the sheet seed', () => {
    for (const entry of ALLOWED_ONE_LANGUAGE) {
      expect(entry.toLowerCase()).not.toContain('documentpaperseed');
      expect(entry.toLowerCase()).not.toContain('paper_seed');
      expect(entry.toLowerCase()).not.toContain('paperseed');
    }
  });
});

// ---------------------------------------------------------------------------
// Phase 65 decal-set field set (D-13 / D-15)
//
// The additive `decal_sets` root key carries converted Quixel Megascans decal
// records; every path inside stays absolute and byte-equal (D-10). The four
// wire types are declared in both languages with identical snake_case keys, so
// they join the dual-language contract with no one-language exception.
// ---------------------------------------------------------------------------

describe('Phase 65 decal-set field set (D-13 / D-15)', () => {
  it('declares MceDecalSet in both languages', () => {
    expectMemberKeys('MceDecalSet', [
      'id', 'name', 'folder_path', 'maps', 'thumbnail_path', 'width', 'height',
    ]);
  });

  it('declares MceDecalMaps in both languages', () => {
    expectMemberKeys('MceDecalMaps', ['diffuse', 'specular', 'gloss', 'ao', 'normal', 'height']);
  });

  it('declares MceDecalMapEntry in both languages', () => {
    expectMemberKeys('MceDecalMapEntry', ['path', 'color_space']);
  });

  it('declares MceLibraryImageRef in both languages', () => {
    expectMemberKeys('MceLibraryImageRef', [
      'id', 'original_filename', 'source_path', 'thumbnail_path', 'width', 'height', 'format',
    ]);
  });

  it('did not claim a one-language exception for any decal field', () => {
    for (const entry of ALLOWED_ONE_LANGUAGE) {
      expect(entry.toLowerCase()).not.toContain('decal');
    }
  });

  it('the one-language exception list is unchanged by this plan (literal snapshot)', () => {
    expect([...ALLOWED_ONE_LANGUAGE]).toEqual(['MceSequence.fps']);
  });
});
