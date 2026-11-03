import { describe, expect, it } from '@jest/globals';
import {
  MIN_SHEET_HEIGHT,
  pickSnapTarget,
  resolveSnapHeights,
  rubberBand,
} from '../utils/snap';

describe('resolveSnapHeights', () => {
  it('converts percentages, pixels and auto into ascending unique heights', () => {
    expect(
      resolveSnapHeights(['90%', 200, '50%', 'auto'], 1000, 940, 300)
    ).toEqual([200, 300, 500, 900]);
  });

  it('clamps to the minimum and the maximum height', () => {
    expect(resolveSnapHeights([10, 5000], 1000, 940, 0)).toEqual([
      MIN_SHEET_HEIGHT,
      940,
    ]);
  });

  it('drops invalid points and never returns an empty list', () => {
    expect(resolveSnapHeights(['abc%' as never], 1000, 940, 0)).toEqual([
      MIN_SHEET_HEIGHT,
    ]);
  });
});

describe('pickSnapTarget', () => {
  const snapYs = [600, 100]; // lowest position first, top position last
  const closedY = 1000;

  it('settles on the nearest snap point', () => {
    expect(
      pickSnapTarget({
        y: 420,
        velocityY: 0,
        snapYs,
        closedY,
        dismissible: true,
      })
    ).toEqual({ y: 600, index: 0 });
    expect(
      pickSnapTarget({
        y: 300,
        velocityY: 0,
        snapYs,
        closedY,
        dismissible: true,
      })
    ).toEqual({ y: 100, index: 1 });
  });

  it('uses velocity to project the release point', () => {
    expect(
      pickSnapTarget({
        y: 500,
        velocityY: -2000,
        snapYs,
        closedY,
        dismissible: true,
      })
    ).toEqual({ y: 100, index: 1 });
  });

  it('dismisses on a fast downward fling', () => {
    expect(
      pickSnapTarget({
        y: 150,
        velocityY: 1500,
        snapYs,
        closedY,
        dismissible: true,
      })
    ).toEqual({ y: closedY, index: -1 });
  });

  it('dismisses when released well below the lowest snap point', () => {
    expect(
      pickSnapTarget({
        y: 850,
        velocityY: 0,
        snapYs,
        closedY,
        dismissible: true,
      })
    ).toEqual({ y: closedY, index: -1 });
  });

  it('never dismisses a non-dismissible sheet', () => {
    expect(
      pickSnapTarget({
        y: 950,
        velocityY: 3000,
        snapYs,
        closedY,
        dismissible: false,
      })
    ).toEqual({ y: 600, index: 0 });
  });
});

describe('rubberBand', () => {
  it('grows slower than the pull distance and never exceeds the dimension', () => {
    const a = rubberBand(100, 800);
    const b = rubberBand(400, 800);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(b - a).toBeLessThan(300);
    expect(rubberBand(100000, 800)).toBeLessThan(800);
    expect(rubberBand(0, 800)).toBe(0);
  });
});
