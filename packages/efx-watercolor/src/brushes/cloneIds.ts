// ============================================================
//  cloneIds — the `${baseId}#vN` tip-variation clone-id law
//  (quick 261212-p1x).
//
//  A clone is a plain mask-registry entry — `${baseId}#vN` with N in
//  0..3 (the four flip combinations) — behind the existing per-stroke
//  `textureId` seam. The BASE id stays the recorded, pickable and
//  payload-carried identity; the clone suffix is internal to the mask
//  registry and to a stroke's recorded textureId (D-01 / D-03).
//
//  ONE parser, three consumers: `resolveStrokeBrush` /
//  `isTexturedBristleResponse` (the clone→base fallback, D-02) and
//  `isStudyTipTexture` (a study-tip clone must keep the study sampler
//  law). No caller may hand-roll the split.
//
//  Preact-free by law and ZERO imports: this module is part of the
//  package core's brushes subpath.
// ============================================================

/** The four clone variants: identity, H, V and HV flips (D-05). */
export const CLONE_VARIANT_COUNT = 4

/**
 * The STRICT inverse law: the base may not contain '#' (a chained
 * suffix such as `a#v0#v1` is refused) and the variant is one digit
 * in 0..3 — `#v04`, `#v4`, `#v-1` and trailing junk never match.
 */
const CLONE_ID_PATTERN = /^([^#]+)#v([0-3])$/

/**
 * Mint one clone id. Returns `null` — never an out-of-law string —
 * unless the base id is non-empty with no '#' and the variant is an
 * integer in 0..3, so callers cannot mint an id `baseIdForCloneId`
 * would later refuse.
 */
export function cloneIdFor(baseId: string, variant: number): string | null {
  if (typeof baseId !== 'string' || baseId.length === 0 || baseId.includes('#')) return null
  if (!Number.isInteger(variant) || variant < 0 || variant >= CLONE_VARIANT_COUNT) return null
  return `${baseId}#v${variant}`
}

/**
 * The base id of a clone id, `null` for anything that is not exactly
 * one `${baseId}#vN` suffix (D-02: the caller then treats it as a
 * plain texture id, never as some other tip).
 */
export function baseIdForCloneId(id: string): string | null {
  if (typeof id !== 'string') return null
  const match = CLONE_ID_PATTERN.exec(id)
  return match === null ? null : match[1]!
}
