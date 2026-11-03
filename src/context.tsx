import { createContext, useContext, useMemo } from 'react';
import type { NativeGesture } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';
import type {
  SheetActions,
  SheetEntry,
  SheetId,
  SheetRenderContext,
  SheetsApi,
} from './types';

export const ActionsContext = createContext<SheetActions | null>(null);
export const StackContext = createContext<SheetEntry[]>([]);
export const RemoveContext = createContext<(id: SheetId) => void>(() => {});

/** Shared values one sheet exposes to the scroll view inside it. */
export interface SheetInstance extends SheetRenderContext {
  y: SharedValue<number>;
  topY: SharedValue<number>;
  scrollY: SharedValue<number>;
  hasScroll: SharedValue<boolean>;
  scrollGesture: NativeGesture;
}

export const SheetInstanceContext = createContext<SheetInstance | null>(null);

/** Open and close sheets from anywhere under `SheetProvider`. */
export function useSheets(): SheetsApi {
  const actions = useContext(ActionsContext);
  const entries = useContext(StackContext);
  if (!actions) {
    throw new Error('useSheets must be used inside <SheetProvider>.');
  }
  return useMemo(
    () => ({
      ...actions,
      stack: entries.filter((e) => e.status === 'open').map((e) => e.id),
    }),
    [actions, entries]
  );
}

/** Information about the sheet the calling component is rendered in. */
export function useSheet(): SheetRenderContext {
  const instance = useContext(SheetInstanceContext);
  if (!instance) {
    throw new Error(
      'useSheet must be used inside a sheet rendered by SheetProvider.'
    );
  }
  return instance;
}
