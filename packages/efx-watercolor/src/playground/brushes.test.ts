// ============================================================
//  Brush groups (Phase 64, MED-26 / MED-27 / MED-29).
//
//  Every restated literal here is deliberate: the classification
//  table, the eleven legacy ids in their current order, the two
//  appended ids, the acrylic presets' overridden fields against
//  the recorded spec table, and each response's landing bag
//  (quick 261124-tje). A drifted number fails the pin.
//
//  The group helpers are read through a namespace import and a
//  local cast, so a missing export fails as an assertion in each
//  test instead of an ESM "does not provide an export named"
//  load error (which would make the TDD RED evidence invalid).
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import * as brushesModule from './brushes'
import { BRUSH_PRESETS, CUSTOM_BASE, TIP_SIZE, buildBrush, isBristleResponse, isStudyTipTexture } from './brushes'
import type { BrushPreset } from './brushes'

type MediumIdLike = 'watercolor' | 'acrylic'

interface BrushSection {
  group: MediumIdLike
  presets: BrushPreset[]
}

interface GroupHelpers {
  brushGroupOrder?: readonly MediumIdLike[]
  brushGroupLabels?: Readonly<Record<MediumIdLike, string>>
  brushGroupOf?: (preset: BrushPreset) => MediumIdLike
  brushSections?: (presets: BrushPreset[]) => BrushSection[]
  isSurfaceBristleResponse?: (b: { id: string; textureId?: string | null }) => boolean
}

const helpers = brushesModule as unknown as GroupHelpers

/** Fail as an assertion (never a TypeError) when a helper is absent. */
function groupOrder(): readonly MediumIdLike[] {
  expect(typeof helpers.brushGroupOrder, 'brushGroupOrder must be exported').toBe('object')
  expect(Object.isFrozen(helpers.brushGroupOrder), 'brushGroupOrder must be frozen').toBe(true)
  return helpers.brushGroupOrder!
}

function groupLabels(): Readonly<Record<MediumIdLike, string>> {
  expect(typeof helpers.brushGroupLabels, 'brushGroupLabels must be exported').toBe('object')
  expect(Object.isFrozen(helpers.brushGroupLabels), 'brushGroupLabels must be frozen').toBe(true)
  return helpers.brushGroupLabels!
}

function groupOf(preset: BrushPreset): MediumIdLike {
  expect(typeof helpers.brushGroupOf, 'brushGroupOf must be exported').toBe('function')
  return helpers.brushGroupOf!(preset)
}

function surfaceResponse(): (b: { id: string; textureId?: string | null }) => boolean {
  expect(typeof helpers.isSurfaceBristleResponse, 'isSurfaceBristleResponse must be exported').toBe('function')
  return helpers.isSurfaceBristleResponse!
}

function sectionsOf(presets: BrushPreset[]): BrushSection[] {
  expect(typeof helpers.brushSections, 'brushSections must be exported').toBe('function')
  return helpers.brushSections!(presets)
}

function presetById(id: string): BrushPreset {
  const preset = BRUSH_PRESETS.find((candidate) => candidate.id === id)
  expect(preset, `preset '${id}' must exist`).toBeDefined()
  return preset!
}

const GROUPS: MediumIdLike[] = ['watercolor', 'acrylic']

// The two-group classification, restated verbatim.
const CLASSIFICATION: Record<string, MediumIdLike> = {
  round: 'watercolor',
  detail: 'watercolor',
  rigger: 'watercolor',
  flat: 'watercolor',
  hake: 'watercolor',
  filbert: 'watercolor',
  mop: 'watercolor',
  sponge: 'watercolor',
  spatter: 'watercolor',
  sumi: 'watercolor',
  dagger: 'watercolor',
  'bristle-round': 'acrylic',
  'bristle-acrylic': 'acrylic',
  'bristle-impasto-soft': 'acrylic',
  'bristle-impasto-hard': 'acrylic',
  'bristle-chalk': 'acrylic',
  'bristle-fiber-soft': 'acrylic',
  'bristle-solid': 'acrylic',
  'bristle-solid-paint': 'acrylic',
  pen: 'acrylic',
}

// The eleven surviving watercolor ids in their current table order — the
// identity backstop for every recorded stroke.
const LEGACY_IDS = [
  'round',
  'detail',
  'rigger',
  'flat',
  'hake',
  'filbert',
  'mop',
  'sponge',
  'spatter',
  'sumi',
  'dagger',
]

// The nine acrylic responses, in table order (quick 261202-m70 added the five
// new defaults between Gouache and the Pen; quick 261206-bz1 adds Solid
// Bristle before the Pen; quick 261214 adds Solid paint before the Pen;
// Gouache stays FIRST).
const NEW_IDS = [
  'bristle-round',
  'bristle-acrylic',
  'bristle-impasto-soft',
  'bristle-impasto-hard',
  'bristle-chalk',
  'bristle-fiber-soft',
  'bristle-solid',
  'bristle-solid-paint',
  'pen',
]

// The shared base every preset inherits (restated as literals).
const BASE_FIELDS: Record<string, unknown> = {
  aspect: 1,
  rotation: 'fixed',
  angle: 0,
  angleJitter: 0,
  size: [0.011, 0.05],
  pressureSize: 1,
  speedThin: 0,
  spacing: 0.3,
  scatter: 0,
  dabs: 1,
  sizeJitter: 0,
  water: 1,
  load: 1,
  flow: 1,
  capacity: 1,
  grain: 0,
  wetRound: 0.6,
  roughness: 0,
  stampJitter: 0,
}

interface NewPresetSpec {
  name: string
  group: MediumIdLike
  overrides: Record<string, unknown>
}

// The physics record every acrylic response shares, restated verbatim.
const ACRYLIC_PHYSICS_OVERRIDES: Record<string, unknown> = {
  aspect: 0.7,
  rotation: 'follow',
  water: 0.06,
  load: 1.4,
  capacity: 1.6,
  grain: 0.15,
  roughness: 0.4,
  spacing: 0.14,
}

// The nine acrylic responses, restated verbatim. quick 261202-m70: Gouache
// keeps its id and stays FIRST; the five new defaults sit between it and
// the Pen, all sharing the one physics record and the procedural bristle tip.
// quick 261206-bz1: Solid Bristle lands between Fiber soft and the Pen;
// quick 261214 adds Solid paint beside it.
const NEW_PRESETS: Record<string, NewPresetSpec> = {
  'bristle-round': {
    name: 'Gouache',
    group: 'acrylic',
    overrides: { ...ACRYLIC_PHYSICS_OVERRIDES },
  },
  'bristle-acrylic': {
    name: 'Acrylic',
    group: 'acrylic',
    overrides: { ...ACRYLIC_PHYSICS_OVERRIDES },
  },
  'bristle-impasto-soft': {
    name: 'Impasto soft',
    group: 'acrylic',
    overrides: { ...ACRYLIC_PHYSICS_OVERRIDES },
  },
  'bristle-impasto-hard': {
    name: 'Impasto hard',
    group: 'acrylic',
    overrides: { ...ACRYLIC_PHYSICS_OVERRIDES },
  },
  'bristle-chalk': {
    name: 'Chalk',
    group: 'acrylic',
    overrides: { ...ACRYLIC_PHYSICS_OVERRIDES },
  },
  'bristle-fiber-soft': {
    name: 'Fiber soft',
    group: 'acrylic',
    overrides: { ...ACRYLIC_PHYSICS_OVERRIDES },
  },
  'bristle-solid': {
    name: 'Solid Bristle',
    group: 'acrylic',
    // The corrective's pressure-invariant footprint (the study's fixed size).
    overrides: { ...ACRYLIC_PHYSICS_OVERRIDES, pressureSize: 0 },
  },
  'bristle-solid-paint': {
    name: 'Solid paint',
    group: 'acrylic',
    // Solid Bristle duplicated with the Knife-paint-001 tip.
    overrides: { ...ACRYLIC_PHYSICS_OVERRIDES, pressureSize: 0 },
  },
  pen: {
    name: 'Pen 1B',
    group: 'acrylic',
    // 2026-11-27: Pen 1B derives from Gouache — the whole physics
    // record is shared; only the landing bag differs.
    overrides: { ...ACRYLIC_PHYSICS_OVERRIDES },
  },
}

/** A synthetic preset derived from an existing one, with a chosen group. */
function synthetic(id: string, group: MediumIdLike | null): BrushPreset {
  const { group: _group, ...rest } = presetById('round')
  return group === null ? { ...rest, id } : { ...rest, id, group }
}

function identicalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

describe('brush group order and labels', () => {
  it('fixes the two groups in the recorded order', () => {
    expect([...groupOrder()]).toEqual(GROUPS)
  })

  it('maps each group to the D-18 short header name', () => {
    expect({ ...groupLabels() }).toEqual({
      watercolor: 'Watercolor',
      acrylic: 'Medium',
    })
  })

  it('reads an absent group tag as watercolor', () => {
    expect(groupOf(synthetic('synthetic-legacy', null))).toBe('watercolor')
    expect(groupOf(synthetic('synthetic-acrylic', 'acrylic'))).toBe('acrylic')
  })
})

describe('brush preset classification', () => {
  it('classifies every preset exactly as the spec table records', () => {
    expect(BRUSH_PRESETS).toHaveLength(Object.keys(CLASSIFICATION).length)
    for (const preset of BRUSH_PRESETS) {
      const expected = CLASSIFICATION[preset.id]
      expect(expected, `unclassified preset '${preset.id}'`).toBeDefined()
      expect(groupOf(preset), `group of '${preset.id}'`).toBe(expected)
    }
  })

  it('resolves every preset to exactly one group', () => {
    const seen = new Set<string>()
    for (const preset of BRUSH_PRESETS) {
      expect(seen.has(preset.id), `duplicate id '${preset.id}'`).toBe(false)
      seen.add(preset.id)
      expect(GROUPS).toContain(groupOf(preset))
    }
    expect(seen.size).toBe(20)
  })
})

describe('brush preset table identity', () => {
  it('keeps the eleven legacy ids in their current order', () => {
    expect(BRUSH_PRESETS.slice(0, LEGACY_IDS.length).map((p) => p.id)).toEqual(LEGACY_IDS)
  })

  it('appends the nine acrylic ids after the legacy table, each unique', () => {
    expect(BRUSH_PRESETS.slice(LEGACY_IDS.length).map((p) => p.id)).toEqual(NEW_IDS)
    expect(new Set(BRUSH_PRESETS.map((p) => p.id)).size).toBe(BRUSH_PRESETS.length)
  })
})

describe('brush sections helper', () => {
  it('returns the two groups in fixed order with table-ordered members', () => {
    const sections = sectionsOf(BRUSH_PRESETS)
    expect(sections.map((section) => section.group)).toEqual(GROUPS)
    expect(sections.map((section) => section.presets.map((p) => p.id))).toEqual([
      ['round', 'detail', 'rigger', 'flat', 'hake', 'filbert', 'mop', 'sponge', 'spatter', 'sumi', 'dagger'],
      NEW_IDS,
    ])
  })

  it('omits a group whose member list is empty', () => {
    const onlyWatercolor = [synthetic('synthetic-a', 'watercolor')]
    expect(sectionsOf(onlyWatercolor).map((section) => section.group)).toEqual(['watercolor'])

    // Fixed order survives a sparse synthetic list.
    const sparse = [synthetic('synthetic-b', 'acrylic'), synthetic('synthetic-c', null)]
    const sections = sectionsOf(sparse)
    expect(sections.map((section) => section.group)).toEqual(['watercolor', 'acrylic'])
    expect(sections[0].presets.map((p) => p.id)).toEqual(['synthetic-c'])
    expect(sections[1].presets.map((p) => p.id)).toEqual(['synthetic-b'])
  })

  it('returns an empty array for an empty preset list', () => {
    expect(sectionsOf([])).toEqual([])
  })
})

describe('the acrylic responses', () => {
  it('carries the recorded name and group', () => {
    for (const [id, spec] of Object.entries(NEW_PRESETS)) {
      const preset = presetById(id)
      expect(preset.name, `name of '${id}'`).toBe(spec.name)
      expect(groupOf(preset), `group of '${id}'`).toBe(spec.group)
    }
  })

  it('overrides exactly the recorded fields and inherits the rest from the base', () => {
    for (const [id, spec] of Object.entries(NEW_PRESETS)) {
      const preset = presetById(id) as unknown as Record<string, unknown>
      for (const [field, baseValue] of Object.entries(BASE_FIELDS)) {
        const expected = field in spec.overrides ? spec.overrides[field] : baseValue
        expect(preset[field], `${id}.${field}`).toEqual(expected)
      }
      expect(preset.custom, `${id}.custom`).toBeUndefined()
      expect(typeof preset.tip, `${id}.tip must be procedural`).toBe('function')
      expect(preset.hint, `${id} must carry a hint`).toMatch(/\S/)
    }
  })

  it('builds a byte-identical tip for the bristle-engine presets', () => {
    for (const id of NEW_IDS) {
      const first = buildBrush(presetById(id))
      const second = buildBrush(presetById(id))
      expect(first.tipSize, `${id}.tipSize`).toBe(TIP_SIZE)
      expect(identicalBytes(first.tipData, second.tipData), `${id} tip must be deterministic`).toBe(true)
      // A generated tip must actually carry paint, not be an empty mask.
      expect(first.tipData.some((value) => value > 0), `${id} tip must not be empty`).toBe(true)
    }
  })

  it('writes the shared bristle tip on the hair-segment helper, not the cellular one', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const source = readFileSync(resolve(here, 'brushes.ts'), 'utf8')
    const match = source.match(/function\s+(\w*[Bb]ristle\w*)\s*\(/)
    expect(match, 'a shared bristle tip generator must exist').not.toBeNull()
    const body = source.slice(match!.index!, match!.index! + 800)
    expect(body).toContain('hairs(')
    expect(body).not.toContain('worley(')
  })
})

describe('the bristle response predicate (64-21, D-27 revised post-UAT)', () => {
  it('accepts exactly the bristle-engine ids, with or without a texture id', () => {
    // quick 261202-m70: an EXPLICIT id list — Gouache Round, the five new
    // acrylic defaults (CONTEXT locked: no group predicate) and the Pen.
    for (const id of NEW_IDS) {
      expect(isBristleResponse({ id }), `${id} with an absent textureId`).toBe(true)
      expect(isBristleResponse({ id, textureId: null }), `${id} with a null textureId`).toBe(true)
      // Post-UAT 2026-11-19 (GAP-4): a texture pick no longer disables the
      // engine — the tip COMPOSES with the gather (`tipMask`, uTipMix).
      expect(isBristleResponse({ id, textureId: 'mask/acrylic-01' }), `${id} carrying a picked texture`).toBe(true)
    }
  })

  it('accepts every new acrylic default id (the explicit-list law)', () => {
    for (const id of ['bristle-acrylic', 'bristle-impasto-soft', 'bristle-impasto-hard', 'bristle-chalk', 'bristle-fiber-soft']) {
      expect(isBristleResponse({ id }), `${id} runs the per-bristle engine`).toBe(true)
    }
  })

  it('refuses every other response, textured or not', () => {
    expect(isBristleResponse({ id: 'round' })).toBe(false)
    expect(isBristleResponse({ id: 'round', textureId: 'mask/acrylic-01' })).toBe(false)
    // Explicit retirement pins: the deleted bristle sibling never runs the
    // per-bristle engine, the retired `chalk` id (distinct from the new
    // `bristle-chalk` response) stays non-bristle, and the surviving
    // asymmetric watercolor response (flat) stays non-bristle.
    expect(isBristleResponse({ id: 'bristle-flat' })).toBe(false)
    expect(isBristleResponse({ id: 'chalk' })).toBe(false)
    expect(isBristleResponse({ id: 'chalk', textureId: 'mask/acrylic-01' })).toBe(false)
    expect(isBristleResponse({ id: 'flat' })).toBe(false)
    // The explicit list is a MEMBERSHIP test, never a group predicate: an
    // unknown `bristle-` prefix must not sneak into the engine path.
    expect(isBristleResponse({ id: 'bristle-unknown' })).toBe(false)
  })

  it('routes the surface engine for the eight bristle-* responses but not Pen 1B (261209-hck)', () => {
    // quick 261209-hck: the SURFACE routing set is BRISTLE_RESPONSE_IDS minus
    // `pen` (artist decision 2026-12-09) — a closed membership set, never a
    // prefix predicate. Pen STAYS a bristle response: the carrier, physics,
    // relief and edge layer keep the family predicate.
    for (const id of ['bristle-round', 'bristle-acrylic', 'bristle-impasto-soft', 'bristle-impasto-hard', 'bristle-chalk', 'bristle-fiber-soft', 'bristle-solid', 'bristle-solid-paint']) {
      expect(isBristleResponse({ id }), `${id} stays a bristle response`).toBe(true)
      expect(surfaceResponse()({ id }), `${id} runs the shared surface routing`).toBe(true)
    }
    expect(isBristleResponse({ id: 'pen' }), 'Pen 1B stays a bristle response (carrier/physics/relief/edge layer)').toBe(true)
    expect(surfaceResponse()({ id: 'pen' }), 'Pen 1B is OUT of the shared surface routing (artist decision 2026-12-09: fine-edge identity + measured +40 % bake)').toBe(false)
    expect(surfaceResponse()({ id: 'bristle-unknown' }), 'still a closed membership set, never a prefix predicate').toBe(false)
  })
})

describe('the study tip texture gate (2026-12-07)', () => {
  it('accepts exactly the Solid Bristle family crops', () => {
    expect(isStudyTipTexture('wc/default-bristle-solid')).toBe(true)
    expect(isStudyTipTexture('wc/default-bristle-solid-02')).toBe(true)
    expect(isStudyTipTexture('wc/default-bristle-solid-03')).toBe(true)
  })

  it('refuses every other mask source — they take the dab-space footprint law', () => {
    expect(isStudyTipTexture('wc/default-wootha-002')).toBe(false)
    expect(isStudyTipTexture('wc/default-wootha-charcoal-023')).toBe(false)
    expect(isStudyTipTexture('wc/custom-0123456789abcdef')).toBe(false)
    expect(isStudyTipTexture(null)).toBe(false)
    expect(isStudyTipTexture(undefined)).toBe(false)
    expect(isStudyTipTexture('')).toBe(false)
  })
})

// quick 261121-umu: the acrylic family's per-response pressureLink. It is a
// compile-time-only field (the `group` precedent) — no serializer, no `.mce`
// field. An absent field reads as the shipped link 1.
describe('the acrylic pressureLink (quick 261121-umu)', () => {
  const linkOf = (preset: BrushPreset): number | undefined =>
    (preset as unknown as { pressureLink?: number }).pressureLink
  const brushLinkOf = (id: string): number | undefined =>
    (buildBrush(presetById(id)) as unknown as { pressureLink?: number }).pressureLink

  it('only the acrylic responses state a pressureLink', () => {
    const linked = BRUSH_PRESETS.filter((preset) => linkOf(preset) !== undefined)
    expect(linked.map((preset) => preset.id)).toEqual(NEW_IDS)
    expect(linkOf(presetById('bristle-round')), 'bristle-round pressureLink').toBe(0)
    expect(linkOf(presetById('pen')), 'pen pressureLink').toBe(0)
    for (const id of NEW_IDS) {
      expect(linkOf(presetById(id)), `${id} pressureLink`).toBe(0)
    }
  })

  it('buildBrush carries the pressureLink', () => {
    expect(brushLinkOf('bristle-round'), 'a bristle brush carries its link').toBe(0)
    expect(brushLinkOf('pen'), 'the pen carries its link').toBe(0)
    expect('pressureLink' in buildBrush(presetById('round')), 'a non-acrylic brush states no link').toBe(false)
  })

  it('BASE and CUSTOM_BASE do not state a pressureLink', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const source = readFileSync(resolve(here, 'brushes.ts'), 'utf8')
    const baseStart = source.indexOf('const BASE:')
    const baseEnd = source.indexOf('const define =')
    expect(baseStart, 'the BASE table must exist').toBeGreaterThanOrEqual(0)
    expect(baseEnd, 'the define helper must follow BASE').toBeGreaterThan(baseStart)
    expect(source.slice(baseStart, baseEnd), 'BASE never states a pressureLink').not.toContain('pressureLink')
    expect('pressureLink' in presetById('round'), 'a define-built preset inherits no link').toBe(false)
    expect('pressureLink' in CUSTOM_BASE, 'CUSTOM_BASE states no link').toBe(false)
  })
})

// 2026-11-21 (the artist's fast-hand report): the acrylic family's per-
// response speedLink — 0 removes hand speed from the bristle contact gate so
// Dry alone decides whether the paint runs out. Same compile-time-only field
// contract as pressureLink; an absent field reads as the shipped 1.
describe('the acrylic speedLink (2026-11-21)', () => {
  const linkOf = (preset: BrushPreset): number | undefined =>
    (preset as unknown as { speedLink?: number }).speedLink

  it('only the acrylic responses state a speedLink', () => {
    const linked = BRUSH_PRESETS.filter((preset) => linkOf(preset) !== undefined)
    expect(linked.map((preset) => preset.id)).toEqual(NEW_IDS)
    expect(linkOf(presetById('bristle-round')), 'bristle-round speedLink').toBe(0)
    expect(linkOf(presetById('pen')), 'pen speedLink').toBe(0)
    for (const id of NEW_IDS) {
      expect(linkOf(presetById(id)), `${id} speedLink`).toBe(0)
    }
  })

  it('buildBrush carries the speedLink', () => {
    expect(
      (buildBrush(presetById('bristle-round')) as unknown as { speedLink?: number }).speedLink,
      'a bristle brush carries its link',
    ).toBe(0)
    expect(
      (buildBrush(presetById('pen')) as unknown as { speedLink?: number }).speedLink,
      'the pen carries its link',
    ).toBe(0)
    expect('speedLink' in buildBrush(presetById('round')), 'a non-acrylic brush states no link').toBe(false)
  })

  it('BASE and CUSTOM_BASE do not state a speedLink', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const source = readFileSync(resolve(here, 'brushes.ts'), 'utf8')
    const baseStart = source.indexOf('const BASE:')
    const baseEnd = source.indexOf('const define =')
    expect(baseStart, 'the BASE table must exist').toBeGreaterThanOrEqual(0)
    expect(baseEnd, 'the define helper must follow BASE').toBeGreaterThan(baseStart)
    expect(source.slice(baseStart, baseEnd), 'BASE never states a speedLink').not.toContain('speedLink')
    expect('speedLink' in presetById('round'), 'a define-built preset inherits no link').toBe(false)
    expect('speedLink' in CUSTOM_BASE, 'CUSTOM_BASE states no link').toBe(false)
  })
})

// quick 261124-tje: the per-brush LANDING BAGS. COMPILE-TIME ONLY (the
// `group` precedent): every pick loads these values into the live paint
// controls; nothing serializes them, there is no `.mce` field and a stroke
// persists the response id.
describe('the per-brush defaults bags (quick 261124-tje, quick 261202-m70)', () => {
  interface DefaultsBag {
    sizePx?: number
    color?: string
    grain?: number
    load?: number
    pickup?: number
    opacity?: number
    dry?: number
    feather?: number
    featherNoise?: number
    featherFalloff?: number
    emboss?: number
    reliefReplace?: number
    reliefEdge?: number
    reliefPressure?: number
    edgeBlur?: number
    edgeBlurFalloff?: number
    fiberWarp?: number
    fiberLine?: number
    fiberCell?: number
    fiberValue?: number
    textureId?: string | null
    tipMode?: 'projection' | 'brush' | 'spray'
    tipStep?: number
  }
  const defaultsOf = (preset: BrushPreset): DefaultsBag | undefined =>
    (preset as unknown as { defaults?: DefaultsBag }).defaults

  // The artist's exact 16 values per response (CONTEXT, locked; quick
  // 261220-owk adds reliefReplace; quick 261221-fte lands it at 100 on the
  // eight surface responses; quick 261222-vo7 adds reliefEdge, default 20), opacity
  // stored as DISPLAYED (the store inverts it into `edgeFade`) and the tip
  // binding carried as `textureId` (null = procedural, no texture).
  const SIX_BAGS: Record<string, DefaultsBag> = {
    'bristle-round': {
      sizePx: 60,
      opacity: 98,
      grain: 30,
      load: 100,
      pickup: 15,
      edgeBlur: 0,
      edgeBlurFalloff: 50,
      dry: 30,
      featherNoise: 0,
      featherFalloff: 50,
      fiberWarp: 4,
      fiberLine: 35,
      fiberCell: 5,
      fiberValue: 10,
      emboss: 1,
      reliefReplace: 100,
      reliefEdge: 20,
      reliefPressure: 50,
      textureId: null,
    },
    'bristle-acrylic': {
      sizePx: 120,
      opacity: 100,
      grain: 50,
      load: 50,
      pickup: 100,
      edgeBlur: 0,
      edgeBlurFalloff: 50,
      dry: 15,
      featherNoise: 5,
      featherFalloff: 85,
      fiberWarp: 85,
      fiberLine: 0,
      fiberCell: 0,
      fiberValue: 0,
      emboss: 2,
      reliefReplace: 100,
      reliefEdge: 20,
      reliefPressure: 50,
      textureId: null,
    },
    'bristle-impasto-soft': {
      sizePx: 160,
      opacity: 100,
      grain: 50,
      load: 100,
      pickup: 30,
      edgeBlur: 0,
      edgeBlurFalloff: 30,
      dry: 0,
      featherNoise: 25,
      featherFalloff: 100,
      fiberWarp: 100,
      fiberLine: 0,
      fiberCell: 0,
      fiberValue: 0,
      emboss: 2,
      reliefReplace: 100,
      reliefEdge: 20,
      reliefPressure: 50,
      textureId: 'wc/default-wootha-charcoal-017',
      tipMode: 'spray',
      tipStep: 40,
    },
    'bristle-impasto-hard': {
      sizePx: 300,
      opacity: 100,
      grain: 50,
      load: 100,
      pickup: 100,
      edgeBlur: 0,
      edgeBlurFalloff: 50,
      dry: 0,
      featherNoise: 35,
      featherFalloff: 100,
      fiberWarp: 100,
      fiberLine: 0,
      fiberCell: 0,
      fiberValue: 0,
      emboss: 2,
      reliefReplace: 100,
      reliefEdge: 20,
      reliefPressure: 50,
      textureId: 'wc/default-knife-paint-001',
      tipMode: 'brush',
    },
    'bristle-chalk': {
      sizePx: 85,
      opacity: 100,
      grain: 50,
      load: 100,
      pickup: 50,
      edgeBlur: 0,
      edgeBlurFalloff: 50,
      dry: 0,
      featherNoise: 75,
      featherFalloff: 100,
      fiberWarp: 100,
      fiberLine: 0,
      fiberCell: 0,
      fiberValue: 0,
      emboss: 1,
      reliefReplace: 100,
      reliefEdge: 20,
      reliefPressure: 50,
      textureId: 'wc/default-knife-paint-001',
    },
    'bristle-fiber-soft': {
      sizePx: 100,
      opacity: 100,
      grain: 33,
      load: 25,
      pickup: 15,
      edgeBlur: 50,
      edgeBlurFalloff: 100,
      dry: 0,
      featherNoise: 0,
      featherFalloff: 100,
      fiberWarp: 31,
      fiberLine: 20,
      fiberCell: 10,
      fiberValue: 20,
      emboss: 0,
      reliefReplace: 100,
      reliefEdge: 20,
      reliefPressure: 50,
      textureId: 'wc/default-brush-018',
    },
    'bristle-solid': {
      sizePx: 120,
      opacity: 100,
      grain: 35,
      load: 43,
      pickup: 100,
      edgeBlur: 0,
      edgeBlurFalloff: 50,
      dry: 0,
      featherNoise: 5,
      featherFalloff: 100,
      fiberWarp: 50,
      fiberLine: 0,
      fiberCell: 0,
      fiberValue: 0,
      emboss: 1,
      reliefReplace: 100,
      reliefEdge: 20,
      reliefPressure: 50,
      textureId: 'wc/default-brush-011',
    },
    'bristle-solid-paint': {
      sizePx: 120,
      opacity: 100,
      grain: 35,
      load: 43,
      pickup: 100,
      edgeBlur: 0,
      edgeBlurFalloff: 50,
      dry: 0,
      featherNoise: 5,
      featherFalloff: 100,
      fiberWarp: 50,
      fiberLine: 0,
      fiberCell: 0,
      fiberValue: 0,
      emboss: 1,
      reliefReplace: 100,
      reliefEdge: 20,
      reliefPressure: 50,
      textureId: 'wc/default-knife-paint-001',
    },
  }

  it('pins the eight acrylic bags: the artist’s exact 16 values and tip binding', () => {
    for (const [id, bag] of Object.entries(SIX_BAGS)) {
      const actual = defaultsOf(presetById(id))
      expect(actual, `${id} carries a bag`).toBeDefined()
      expect(actual, `${id} bag`).toEqual(bag)
      // 16 landing values + the texture binding key, plus the Tip-spacing
      // keys a response names (quick 261214).
      const expectedKeys =
        19 + (bag.tipMode !== undefined ? 1 : 0) + (bag.tipStep !== undefined ? 1 : 0)
      expect(Object.keys(actual!).sort(), `${id} key count`).toHaveLength(expectedKeys)
      expect(Object.keys(actual!).sort(), `${id} names no colour`).not.toContain('color')
      expect(Object.keys(actual!).sort(), `${id} names no legacy feather`).not.toContain('feather')
      for (const fluid of ['water', 'flow', 'bleed', 'edge', 'viscosity', 'refill']) {
        expect(Object.keys(actual!), `${id} never names ${fluid}`).not.toContain(fluid)
      }
    }
  })

  it('binds exactly the SEVEN bundled tips and clears the TWO procedural ones', () => {
    expect(defaultsOf(presetById('bristle-round'))!.textureId, 'Gouache is procedural').toBeNull()
    expect(defaultsOf(presetById('bristle-acrylic'))!.textureId, 'Acrylic is procedural').toBeNull()
    expect(defaultsOf(presetById('bristle-solid'))!.textureId).toBe('wc/default-brush-011')
    expect(defaultsOf(presetById('bristle-solid-paint'))!.textureId).toBe(
      'wc/default-knife-paint-001',
    )
    expect(defaultsOf(presetById('bristle-impasto-soft'))!.textureId).toBe(
      'wc/default-wootha-charcoal-017',
    )
    expect(defaultsOf(presetById('bristle-impasto-hard'))!.textureId).toBe(
      'wc/default-knife-paint-001',
    )
    expect(defaultsOf(presetById('bristle-chalk'))!.textureId).toBe(
      'wc/default-knife-paint-001',
    )
    expect(defaultsOf(presetById('bristle-fiber-soft'))!.textureId).toBe('wc/default-brush-018')
    expect(defaultsOf(presetById('pen'))!.textureId).toBe('wc/default-brush-018')
  })

  it('pins the Pen 1B bag: size 15 px, pigment #333537, Brush-018 tip', () => {
    const bag = defaultsOf(presetById('pen'))
    expect(bag).toEqual({
      sizePx: 15,
      grain: 25,
      load: 100,
      pickup: 0,
      opacity: 100,
      edgeBlur: 0,
      edgeBlurFalloff: 50,
      dry: 0,
      feather: 100,
      featherNoise: 60,
      featherFalloff: 100,
      fiberWarp: 0,
      fiberLine: 0,
      fiberCell: 0,
      fiberValue: 0,
      emboss: 0,
      reliefReplace: 0,
      reliefEdge: 0,
      reliefPressure: 50,
      textureId: 'wc/default-brush-018',
      color: '#333537',
    })
    expect(Object.keys(bag!).sort(), 'exactly the twenty-one landing keys').toEqual([
      'color',
      'dry',
      'edgeBlur',
      'edgeBlurFalloff',
      'emboss',
      'feather',
      'featherFalloff',
      'featherNoise',
      'fiberCell',
      'fiberLine',
      'fiberValue',
      'fiberWarp',
      'grain',
      'load',
      'opacity',
      'pickup',
      'reliefEdge',
      'reliefPressure',
      'reliefReplace',
      'sizePx',
      'textureId',
    ])
  })

  it('states no bag on any other preset', () => {
    for (const preset of BRUSH_PRESETS) {
      if (NEW_IDS.includes(preset.id)) continue
      expect(defaultsOf(preset), `${preset.id} carries no bag`).toBeUndefined()
    }
  })

  it('buildBrush carries the same bag reference (compile-time-only, no serializer)', () => {
    for (const id of NEW_IDS) {
      expect(
        (buildBrush(presetById(id)) as unknown as { defaults?: DefaultsBag }).defaults,
        `${id} built brush`,
      ).toBe(defaultsOf(presetById(id)))
    }
  })
})
