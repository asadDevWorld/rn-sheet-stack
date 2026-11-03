import type { ResolvedSheetOptions, SheetOptions } from './types';

export const DEFAULT_OPTIONS = {
  snapPoints: ['auto'],
  initialSnap: 0,
  dismissible: true,
  backdropOpacity: 0.4,
  handle: true,
  keyboardBehavior: 'padding',
  stackScale: 0.94,
  stackOffset: 12,
} satisfies Omit<ResolvedSheetOptions, 'render'>;

export function resolveOptions(options: SheetOptions): ResolvedSheetOptions {
  const merged: ResolvedSheetOptions = {
    ...DEFAULT_OPTIONS,
    ...stripUndefined(options),
  };
  if (merged.snapPoints.length === 0) {
    merged.snapPoints = DEFAULT_OPTIONS.snapPoints;
  }
  merged.initialSnap = Math.min(
    Math.max(0, merged.initialSnap),
    merged.snapPoints.length - 1
  );
  merged.backdropOpacity = Math.min(Math.max(0, merged.backdropOpacity), 1);
  return merged;
}

function stripUndefined<T extends object>(obj: T): T {
  const out = {} as T;
  for (const key of Object.keys(obj) as (keyof T)[]) {
    if (obj[key] !== undefined) {
      out[key] = obj[key];
    }
  }
  return out;
}
