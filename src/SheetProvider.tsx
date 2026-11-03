import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActionsContext, RemoveContext, StackContext } from './context';
import { resolveOptions } from './defaults';
import { SheetHost } from './SheetHost';
import type { SheetActions, SheetEntry, SheetId } from './types';

interface Props {
  children: ReactNode;
}

/**
 * Put this once near the root of the app, inside `GestureHandlerRootView` and `SafeAreaProvider`.
 */
export function SheetProvider({ children }: Props) {
  const [entries, setEntries] = useState<SheetEntry[]>([]);
  const counter = useRef(0);

  const actions = useMemo<SheetActions>(
    () => ({
      push: (options) => {
        counter.current += 1;
        const id = `sheet-${counter.current}`;
        setEntries((prev) => [
          ...prev,
          { id, options: resolveOptions(options), status: 'open' },
        ]);
        return id;
      },
      dismiss: (id) => {
        setEntries((prev) =>
          prev.map((e) => (e.id === id ? { ...e, status: 'closing' } : e))
        );
      },
      pop: () => {
        setEntries((prev) => {
          const openEntries = prev.filter((e) => e.status === 'open');
          const top = openEntries[openEntries.length - 1];
          if (!top) {
            return prev;
          }
          return prev.map((e) =>
            e.id === top.id ? { ...e, status: 'closing' } : e
          );
        });
      },
      popAll: () => {
        setEntries((prev) => prev.map((e) => ({ ...e, status: 'closing' })));
      },
      update: (id, patch) => {
        setEntries((prev) =>
          prev.map((e) =>
            e.id === id
              ? { ...e, options: resolveOptions({ ...e.options, ...patch }) }
              : e
          )
        );
      },
    }),
    []
  );

  const remove = useCallback((id: SheetId) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  return (
    <ActionsContext.Provider value={actions}>
      <RemoveContext.Provider value={remove}>
        <StackContext.Provider value={entries}>
          {children}
          <SheetHost />
        </StackContext.Provider>
      </RemoveContext.Provider>
    </ActionsContext.Provider>
  );
}
