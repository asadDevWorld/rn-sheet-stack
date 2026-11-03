import type { SnapPoint } from '../types';

export const MIN_SHEET_HEIGHT = 80;

/**
 * Turn snap points into pixel heights, ascending, clamped, without duplicates.
 * `autoHeight` is the measured content height used for 'auto'.
 */
export function resolveSnapHeights(
  points: SnapPoint[],
  containerHeight: number,
  maxHeight: number,
  autoHeight: number
): number[] {
  const heights: number[] = [];
  for (const point of points) {
    let h: number;
    if (point === 'auto') {
      h = autoHeight;
    } else if (typeof point === 'number') {
      h = point;
    } else {
      h = (parseFloat(point) / 100) * containerHeight;
    }
    if (!Number.isFinite(h)) {
      continue;
    }
    heights.push(
      Math.round(Math.min(Math.max(h, MIN_SHEET_HEIGHT), maxHeight))
    );
  }
  const unique = Array.from(new Set(heights)).sort((a, b) => a - b);
  if (unique.length === 0) {
    return [Math.round(Math.min(MIN_SHEET_HEIGHT, maxHeight))];
  }
  return unique;
}

/** iOS-style resistance: the further you pull, the less it moves. */
export function rubberBand(
  distance: number,
  dimension: number,
  coefficient = 0.55
): number {
  'worklet';
  if (distance <= 0 || dimension <= 0) {
    return 0;
  }
  return (1 - 1 / ((distance * coefficient) / dimension + 1)) * dimension;
}

export interface SnapTarget {
  y: number;
  /** Index into snapYs, or -1 for dismiss. */
  index: number;
}

export const FLING_VELOCITY = 1200;
const PROJECTION = 0.15;

/**
 * Decide where the sheet should settle after a release.
 * `snapYs` are translateY values in the same order as the resolved heights (so the first
 * entry is the lowest position). `closedY` is the off-screen position.
 */
export function pickSnapTarget(params: {
  y: number;
  velocityY: number;
  snapYs: number[];
  closedY: number;
  dismissible: boolean;
}): SnapTarget {
  'worklet';
  const { y, velocityY, snapYs, closedY, dismissible } = params;
  const lowestY = snapYs[0] ?? closedY;
  const projected = y + velocityY * PROJECTION;

  if (dismissible) {
    if (velocityY > FLING_VELOCITY) {
      return { y: closedY, index: -1 };
    }
    if (projected > lowestY + (closedY - lowestY) * 0.5) {
      return { y: closedY, index: -1 };
    }
  }

  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < snapYs.length; i++) {
    const candidate = snapYs[i];
    if (candidate === undefined) {
      continue;
    }
    const distance = Math.abs(candidate - projected);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return { y: snapYs[best] ?? lowestY, index: best };
}
