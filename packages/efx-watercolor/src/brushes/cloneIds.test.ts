// ============================================================
//  cloneIds — the strict `${baseId}#vN` clone-id law (quick 261212-p1x).
//
//  Laws pinned here:
//    LAW 1  exactly CLONE_VARIANT_COUNT (4) variants: 0, 1, 2, 3
//    LAW 2  `cloneIdFor` refuses anything it cannot mint lawfully —
//           an empty base, a base that already carries a '#' and a
//           non-integer or out-of-range variant answer null
//    LAW 3  `baseIdForCloneId` is the STRICT inverse: only
//           `/^([^#]+)#v([0-3])$/` — a chained suffix, a plain id,
//           '#v4' and any trailing junk answer null (D-02 / D-05)
//
//  Assertion style: scalar predicates (toBe) so TAP diagnostics stay
//  one-line and the RED evidence classifier parses.
// ============================================================

import { describe, expect, it } from 'vitest'
import { CLONE_VARIANT_COUNT, baseIdForCloneId, cloneIdFor } from './cloneIds'

describe('cloneIdFor — the four-variant id law', () => {
  it('mints every variant id in the ${baseId}#vN form', () => {
    expect(CLONE_VARIANT_COUNT).toBe(4)
    expect(cloneIdFor('wc/custom-abc123def456', 0)).toBe('wc/custom-abc123def456#v0')
    expect(cloneIdFor('wc/custom-abc123def456', 1)).toBe('wc/custom-abc123def456#v1')
    expect(cloneIdFor('wc/custom-abc123def456', 2)).toBe('wc/custom-abc123def456#v2')
    expect(cloneIdFor('wc/custom-abc123def456', 3)).toBe('wc/custom-abc123def456#v3')
  })

  it('returns null for a variant outside the 0..3 integer range', () => {
    expect(cloneIdFor('wc/custom-abc123def456', 4)).toBe(null)
    expect(cloneIdFor('wc/custom-abc123def456', -1)).toBe(null)
    expect(cloneIdFor('wc/custom-abc123def456', 1.5)).toBe(null)
    expect(cloneIdFor('wc/custom-abc123def456', Number.NaN)).toBe(null)
    expect(cloneIdFor('wc/custom-abc123def456', Number.POSITIVE_INFINITY)).toBe(null)
  })

  it('refuses an empty base id and a base that already carries a #', () => {
    expect(cloneIdFor('', 0)).toBe(null)
    expect(cloneIdFor('wc/custom-abc#v0', 1)).toBe(null)
  })
})

describe('baseIdForCloneId — the strict inverse parser', () => {
  it('round-trips every variant 0..3', () => {
    for (let variant = 0; variant < CLONE_VARIANT_COUNT; variant += 1) {
      const cloneId = cloneIdFor('wc/default-bristle-solid', variant)
      expect(cloneId === null).toBe(false)
      expect(baseIdForCloneId(cloneId!)).toBe('wc/default-bristle-solid')
    }
  })

  it('returns null for a plain id and every out-of-law shape', () => {
    for (const bad of [
      'wc/custom-abc123def456',
      '',
      '#v0',
      'wc/x#v4',
      'wc/x#v-1',
      'wc/x#v10',
      'wc/x#v0x',
      'a#v0#v1',
    ]) {
      expect(baseIdForCloneId(bad)).toBe(null)
    }
  })
})
