import { describe, expect, it } from 'vitest';
import { AQUARELLE_PLACEHOLDER_MAX_BYTES, hasUsableFrameBytes, resolveAquarelleBaseFrame } from './aquarelleFrameBytes';

describe('hasUsableFrameBytes', () => {
  it('refuses a REFERENCE-ONLY record (bytes undefined) without throwing', () => {
    // The exact runtime state that crashed the capture: a frame object exists,
    // its package media never materialized, so bytes is undefined.
    expect(hasUsableFrameBytes({}, 256)).toBe(false);
    expect(hasUsableFrameBytes({ bytes: undefined }, 256)).toBe(false);
    expect(hasUsableFrameBytes({ bytes: null }, 256)).toBe(false);
  });

  it('refuses absent payloads', () => {
    expect(hasUsableFrameBytes(null, 256)).toBe(false);
    expect(hasUsableFrameBytes(undefined, 256)).toBe(false);
  });

  it('refuses placeholders at or below the threshold and accepts real bytes', () => {
    expect(hasUsableFrameBytes({ bytes: new Uint8Array(0) }, 256)).toBe(false);
    expect(hasUsableFrameBytes({ bytes: new Uint8Array(256) }, 256)).toBe(false);
    expect(hasUsableFrameBytes({ bytes: new Uint8Array(257) }, 256)).toBe(true);
  });

  it('is a guard, not a coercion: an empty byte array is not pixels', () => {
    expect(hasUsableFrameBytes({ bytes: new Uint8Array(0) })).toBe(false);
    expect(hasUsableFrameBytes({ bytes: new Uint8Array(1) })).toBe(true);
  });
});

describe('AQUARELLE_PLACEHOLDER_MAX_BYTES (quick 261230-oqo)', () => {
  it('is the ONE placeholder threshold: 256 bytes', () => {
    expect(AQUARELLE_PLACEHOLDER_MAX_BYTES).toBe(256);
  });
});

describe('resolveAquarelleBaseFrame (quick 261230-oqo)', () => {
  const frameOf = (length: number) => ({ bytes: new Uint8Array(length) });

  it('prefers a usable display frame over a usable key payload (identity)', () => {
    const display = frameOf(512);
    const payload = frameOf(4096);
    expect(resolveAquarelleBaseFrame(display, payload)).toBe(display);
  });

  it('resolves a usable key payload when the display frame is missing or a placeholder', () => {
    const payload = frameOf(512);
    expect(resolveAquarelleBaseFrame(frameOf(128), payload)).toBe(payload);
    expect(resolveAquarelleBaseFrame(null, payload)).toBe(payload);
    expect(resolveAquarelleBaseFrame(undefined, payload)).toBe(payload);
  });

  it('threshold boundary: a 257-byte display beats a 4096-byte payload; a 256-byte display does NOT count as usable', () => {
    const display257 = frameOf(257);
    expect(resolveAquarelleBaseFrame(display257, frameOf(4096))).toBe(display257);
    const payload257 = frameOf(257);
    expect(resolveAquarelleBaseFrame(frameOf(256), payload257)).toBe(payload257);
  });

  it('a 256-byte payload does NOT count as usable', () => {
    const display128 = frameOf(128);
    expect(resolveAquarelleBaseFrame(display128, frameOf(256))).toBe(display128);
  });

  it('returns the display frame as-is when neither frame holds usable bytes', () => {
    const placeholder = frameOf(128);
    expect(resolveAquarelleBaseFrame(placeholder, frameOf(256))).toBe(placeholder);
    expect(resolveAquarelleBaseFrame(null, null)).toBeNull();
    expect(resolveAquarelleBaseFrame(undefined, null)).toBeNull();
    expect(resolveAquarelleBaseFrame(null, frameOf(256))).toBeNull();
    expect(resolveAquarelleBaseFrame(undefined, frameOf(256))).toBeNull();
  });

  it('never throws on a reference-only display record (bytes undefined or null)', () => {
    const refOnly: { bytes?: Uint8Array | null } = {};
    expect(resolveAquarelleBaseFrame(refOnly, null)).toBe(refOnly);
    const withUndef: { bytes?: Uint8Array | null } = { bytes: undefined };
    expect(resolveAquarelleBaseFrame(withUndef, null)).toBe(withUndef);
    const withNull: { bytes?: Uint8Array | null } = { bytes: null };
    expect(resolveAquarelleBaseFrame(withNull, null)).toBe(withNull);
    const payload = frameOf(512);
    expect(resolveAquarelleBaseFrame(refOnly, payload)).toBe(payload);
  });

  it('honours a custom exclusive threshold', () => {
    const display32 = frameOf(32);
    const payload200 = frameOf(200);
    expect(resolveAquarelleBaseFrame(display32, payload200, 64)).toBe(payload200);
    expect(resolveAquarelleBaseFrame(display32, payload200, 300)).toBe(display32);
  });
});
