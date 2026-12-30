/**
 * UAT 2026-11-18: a rendered frame payload may be REFERENCE-ONLY. Its package
 * media could not be materialized at open (missing file, io, or a digest
 * mismatch), so the frame object is legal but its `bytes` is UNDEFINED.
 *
 * Every base-selection guard that answered "usable?" with `payload !== null &&
 * payload.bytes.length > …` threw `TypeError` on that record and aborted the
 * cache capture — no frame was ever written, so the paint vanished on the next
 * navigate. The test suite could not see it: the pin was a source-string
 * assertion, and every fixture carried real bytes.
 *
 * This predicate is the ONE answer to "does this frame carry pixels?". A
 * reference-only record is never usable, never a punch source, never a merge
 * base — and never throws.
 */
export function hasUsableFrameBytes(
  payload: { readonly bytes?: Uint8Array | null } | null | undefined,
  minBytesExclusive = 0,
): boolean {
  const bytes = payload?.bytes;
  return bytes instanceof Uint8Array && bytes.length > minBytesExclusive;
}

/**
 * quick 261230-oqo: the ONE placeholder threshold — a key with no committed
 * pixels stores the engine's 128-byte transparent placeholder while a painted
 * sheet is >100 kB. The capture pin and the reference loader both read this
 * constant (moved from PhysicsPaintStudio.tsx L8798).
 */
export const AQUARELLE_PLACEHOLDER_MAX_BYTES = 256;

/**
 * quick 261230-oqo: ONE resolved committed base for the live underlay and the
 * capture pin. The capture-pin precedence: a usable display frame (> threshold)
 * wins; else a usable key payload frame (> threshold) wins; else the display
 * frame as-is. A reference-only record (bytes undefined/null) is never usable
 * and never throws — `hasUsableFrameBytes` is the one guard.
 */
export function resolveAquarelleBaseFrame<Frame extends { readonly bytes?: Uint8Array | null }>(
  displayFrame: Frame | null | undefined,
  keyPayloadFrame: Frame | null | undefined,
  placeholderMaxBytesExclusive = AQUARELLE_PLACEHOLDER_MAX_BYTES,
): Frame | null {
  if (hasUsableFrameBytes(displayFrame, placeholderMaxBytesExclusive)) return displayFrame ?? null;
  if (hasUsableFrameBytes(keyPayloadFrame, placeholderMaxBytesExclusive)) return keyPayloadFrame ?? null;
  return displayFrame ?? null;
}
