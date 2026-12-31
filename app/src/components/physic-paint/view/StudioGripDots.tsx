/**
 * Deterministic Studio grip dot-grid — the timeline's top-edge handle
 * (horizontal) and the right-sidebar toggle (vertical) share one look:
 * 19 dots on a 4px pitch, each a 2×2 block with a 2px gap, two lanes wide.
 *
 * Integer rect geometry + crispEdges renders identical 2px blocks at any
 * pixel phase — the lucide Grip* icons smear into 3px blobs when the
 * container parity shifts their fractional dot centers.
 */
const GRIP_DOT_COUNT = 19;
const GRIP_DOT_STEP = 4;
const GRIP_DOT_SIZE = 2;
const GRIP_LENGTH = GRIP_DOT_COUNT * GRIP_DOT_STEP - (GRIP_DOT_STEP - GRIP_DOT_SIZE);
const GRIP_CROSS = GRIP_DOT_STEP + GRIP_DOT_SIZE;

export interface StudioGripDotsProps {
  orientation: 'horizontal' | 'vertical';
}

export function StudioGripDots({ orientation }: StudioGripDotsProps) {
  const horizontal = orientation === 'horizontal';
  const width = horizontal ? GRIP_LENGTH : GRIP_CROSS;
  const height = horizontal ? GRIP_CROSS : GRIP_LENGTH;
  const dots = [];
  for (let index = 0; index < GRIP_DOT_COUNT; index++) {
    for (let lane = 0; lane < 2; lane++) {
      const along = index * GRIP_DOT_STEP;
      const cross = lane * GRIP_DOT_STEP;
      dots.push(
        <rect
          key={`${index}-${lane}`}
          x={horizontal ? along : cross}
          y={horizontal ? cross : along}
          width={GRIP_DOT_SIZE}
          height={GRIP_DOT_SIZE}
        />,
      );
    }
  }
  return (
    <svg
      class="physics-paint-grip-dots"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="currentColor"
      aria-hidden="true"
    >
      {dots}
    </svg>
  );
}
