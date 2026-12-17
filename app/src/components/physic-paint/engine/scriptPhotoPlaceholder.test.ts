// ============================================================
//  scriptPhotoPlaceholder.test.ts — quick 261217-s2u.
//
//  The canvas wireframe placeholder for a photo placement event:
//  pure geometry (four rotated corners + diagonal endpoints), the
//  three placeholder colours, and the ScriptStrokeOverlay source
//  pins that keep the placeholder group above the stroke outlines.
// ============================================================

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  PHOTO_PLACEHOLDER_COLOR,
  PHOTO_PLACEHOLDER_DESIGNATED_COLOR,
  PHOTO_PLACEHOLDER_OUTLINE_DARK,
  photoPlaceholderGeometry,
} from './scriptPhotoPlaceholder';

const overlaySource = readFileSync(
  fileURLToPath(new URL('./ScriptStrokeOverlay.tsx', import.meta.url)),
  'utf8',
);
const placeholderSource = readFileSync(
  fileURLToPath(new URL('./scriptPhotoPlaceholder.ts', import.meta.url)),
  'utf8',
);

function countOf(source: string, needle: string): number {
  return source.split(needle).length - 1;
}

describe('photoPlaceholderGeometry', () => {
  it('rotation 0 returns the axis-aligned corners clockwise from top-left', () => {
    const geometry = photoPlaceholderGeometry(50, 40, 20, 10, 0);
    expect(geometry.corners[0].x).toBeCloseTo(40, 6);
    expect(geometry.corners[0].y).toBeCloseTo(35, 6);
    expect(geometry.corners[1].x).toBeCloseTo(60, 6);
    expect(geometry.corners[1].y).toBeCloseTo(35, 6);
    expect(geometry.corners[2].x).toBeCloseTo(60, 6);
    expect(geometry.corners[2].y).toBeCloseTo(45, 6);
    expect(geometry.corners[3].x).toBeCloseTo(40, 6);
    expect(geometry.corners[3].y).toBeCloseTo(45, 6);
  });

  it('the diagonal runs corner 0 → corner 2', () => {
    const geometry = photoPlaceholderGeometry(50, 40, 20, 10, 0);
    expect(geometry.diagonalStart).toEqual(geometry.corners[0]);
    expect(geometry.diagonalEnd).toEqual(geometry.corners[2]);
  });

  it('rotation 90 swaps the extents around the centre', () => {
    const geometry = photoPlaceholderGeometry(50, 40, 20, 10, 90);
    const expected = [
      { x: 55, y: 30 },
      { x: 55, y: 50 },
      { x: 45, y: 50 },
      { x: 45, y: 30 },
    ];
    expected.forEach((corner, index) => {
      expect(geometry.corners[index].x).toBeCloseTo(corner.x, 6);
      expect(geometry.corners[index].y).toBeCloseTo(corner.y, 6);
    });
  });

  it('rotation 180 flips every corner through the centre', () => {
    const geometry = photoPlaceholderGeometry(50, 40, 20, 10, 180);
    const expected = [
      { x: 60, y: 45 },
      { x: 40, y: 45 },
      { x: 40, y: 35 },
      { x: 60, y: 35 },
    ];
    expected.forEach((corner, index) => {
      expect(geometry.corners[index].x).toBeCloseTo(corner.x, 6);
      expect(geometry.corners[index].y).toBeCloseTo(corner.y, 6);
    });
    expect(geometry.diagonalStart.x).toBeCloseTo(60, 6);
    expect(geometry.diagonalStart.y).toBeCloseTo(45, 6);
    expect(geometry.diagonalEnd.x).toBeCloseTo(40, 6);
    expect(geometry.diagonalEnd.y).toBeCloseTo(35, 6);
  });

  it('an arbitrary rotation follows x = cx + dx·cosθ − dy·sinθ, y = cy + dx·sinθ + dy·cosθ', () => {
    const cx = 30;
    const cy = 70;
    const width = 40;
    const height = 20;
    const rotation = 30;
    const geometry = photoPlaceholderGeometry(cx, cy, width, height, rotation);
    const theta = (rotation * Math.PI) / 180;
    const offsets: ReadonlyArray<readonly [number, number]> = [
      [-width / 2, -height / 2],
      [width / 2, -height / 2],
      [width / 2, height / 2],
      [-width / 2, height / 2],
    ];
    offsets.forEach(([dx, dy], index) => {
      expect(geometry.corners[index].x).toBeCloseTo(
        cx + dx * Math.cos(theta) - dy * Math.sin(theta),
        6,
      );
      expect(geometry.corners[index].y).toBeCloseTo(
        cy + dx * Math.sin(theta) + dy * Math.cos(theta),
        6,
      );
    });
  });
});

describe('photo placeholder colours', () => {
  it('exports the exact active, designated and dark outline colours', () => {
    expect(PHOTO_PLACEHOLDER_COLOR).toBe('#ffffff');
    expect(PHOTO_PLACEHOLDER_DESIGNATED_COLOR).toBe('#38bdf8');
    expect(PHOTO_PLACEHOLDER_OUTLINE_DARK).toBe('#111111');
  });
});

describe('ScriptStrokeOverlay placeholder source pins (quick 261217-s2u)', () => {
  it('wires exactly one placeholder group per photo event', () => {
    expect(countOf(overlaySource, 'data-testid="photo-placement-placeholder"')).toBe(1);
    expect(countOf(overlaySource, 'data-photo-id=')).toBe(1);
    expect(countOf(overlaySource, 'getAquarellePhotoEventsForFrame(')).toBe(1);
    expect(countOf(overlaySource, 'getDesignatedAquarellePhotoEvent(')).toBe(1);
    expect(countOf(overlaySource, 'resolveReferenceDrawPlacement(')).toBe(1);
    expect(countOf(overlaySource, 'physicPaintVersion.value')).toBe(1);
    expect(countOf(overlaySource, 'photoPlaceholderGeometry(')).toBe(1);
    expect(countOf(placeholderSource, 'photoPlaceholderGeometry(')).toBe(1);
  });

  it('imports the record, designation, stamp placement, store decode signal and geometry module', () => {
    expect(overlaySource).toContain("import { getAquarellePhotoEventsForFrame } from '../view/aquarelleRecordState';");
    expect(overlaySource).toContain("import { getDesignatedAquarellePhotoEvent } from '../view/aquarellePhotoDesignation';");
    expect(overlaySource).toContain("import { resolveReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';");
    expect(overlaySource).toContain("import { physicPaintStore, physicPaintVersion } from '../../../stores/physicPaintStore';");
  });

  it('skips a missing source and guards the zoom before resolving the placement', () => {
    const derivation = overlaySource.slice(
      overlaySource.indexOf('const photoPlaceholders = getAquarellePhotoEventsForFrame(playFrame)'),
      overlaySource.indexOf('const svg = (', overlaySource.indexOf('const photoPlaceholders =')),
    );
    expect(derivation).toContain('const bytes = physicPaintStore.getReferenceSourceBytes(event.sourceRef);');
    expect(derivation).toContain('const image = bytes ? physicPaintStore.getDecodedImage(bytes) : null;');
    expect(derivation).toContain('if (image === null || !(image.width > 0) || !(image.height > 0)) return [];');
    expect(derivation).toContain('const zoom = props.width / event.projectWidth;');
    expect(derivation).toContain('if (!Number.isFinite(zoom) || zoom <= 0) return [];');
    expect(derivation).toContain('resolveReferenceDrawPlacement(');
    expect(derivation).toContain('photoPlaceholderGeometry(');
  });

  it('draws the placeholder group after the stroke groups and inside the svg', () => {
    const transformBox = overlaySource.indexOf('data-testid="stroke-transform-box"');
    const placeholderTestId = overlaySource.indexOf('data-testid="photo-placement-placeholder"');
    const svgClose = overlaySource.indexOf('</svg>');
    expect(transformBox).toBeGreaterThan(-1);
    expect(placeholderTestId).toBeGreaterThan(transformBox);
    expect(svgClose).toBeGreaterThan(placeholderTestId);
  });

  it('colours the designated placement with the designated colour and keeps a dark under-stroke', () => {
    const groupStart = overlaySource.lastIndexOf('{photoPlaceholders.map(', overlaySource.indexOf('data-testid="photo-placement-placeholder"'));
    const group = overlaySource.slice(groupStart, overlaySource.indexOf('</svg>', groupStart));
    expect(group).toContain('placeholder.designated');
    expect(group).toContain('PHOTO_PLACEHOLDER_DESIGNATED_COLOR');
    expect(group).toContain('PHOTO_PLACEHOLDER_COLOR');
    expect(group).toContain('PHOTO_PLACEHOLDER_OUTLINE_DARK');
    expect(group).toContain('diagonalStart');
    expect(group).toContain('diagonalEnd');
    expect(group).toContain("pointerEvents: 'none'");
  });

  it('the overlay stays a hook-free leaf (no effects, signals hooks or state)', () => {
    expect(overlaySource).not.toContain('useEffect');
    expect(overlaySource).not.toContain('useSignal');
    expect(overlaySource).not.toContain('useState');
  });
});
