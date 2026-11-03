import { describe, expect, it, jest } from '@jest/globals';
import React from 'react';
import {
  act,
  configure,
  fireEvent,
  render,
  screen,
} from '@testing-library/react-native';
import { Pressable, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SheetProvider, useSheet, useSheets } from '../index';

// Sheets beneath the top one are hidden from accessibility on purpose.
configure({ defaultIncludeHiddenElements: true });

const METRICS = {
  frame: { x: 0, y: 0, width: 400, height: 800 },
  insets: { top: 50, left: 0, right: 0, bottom: 34 },
};

function Providers({ children }: { children: React.ReactNode }) {
  return (
    <GestureHandlerRootView>
      <SafeAreaProvider initialMetrics={METRICS}>
        <SheetProvider>{children}</SheetProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Trigger() {
  const sheets = useSheets();
  return (
    <View>
      <Text testID="count">{sheets.stack.length}</Text>
      <Pressable
        testID="open"
        onPress={() =>
          sheets.push({
            render: ({ dismiss }) => (
              <View>
                <Text>Sheet content</Text>
                <Pressable testID="close" onPress={dismiss}>
                  <Text>Close</Text>
                </Pressable>
              </View>
            ),
          })
        }
      >
        <Text>Open</Text>
      </Pressable>
      <Pressable testID="popAll" onPress={() => sheets.popAll()}>
        <Text>Pop all</Text>
      </Pressable>
    </View>
  );
}

function layoutHost() {
  // The host renders sheets only once it knows its height.
  const host = screen
    .UNSAFE_getAllByType(View)
    .find(
      (v) =>
        typeof v.props.onLayout === 'function' &&
        v.props.pointerEvents !== undefined
    );
  if (!host) {
    throw new Error('host view not found');
  }
  act(() => {
    host.props.onLayout({
      nativeEvent: { layout: { height: 800, width: 400, x: 0, y: 0 } },
    });
  });
}

describe('SheetProvider', () => {
  it('pushes a sheet, renders its content and reports the stack', () => {
    render(
      <Providers>
        <Trigger />
      </Providers>
    );
    layoutHost();
    expect(screen.getByTestId('count')).toHaveTextContent('0');
    fireEvent.press(screen.getByTestId('open'));
    expect(screen.getByTestId('count')).toHaveTextContent('1');
    expect(screen.getByText('Sheet content')).toBeTruthy();
  });

  it('dismiss marks the sheet closing and removes it from the open stack', () => {
    render(
      <Providers>
        <Trigger />
      </Providers>
    );
    layoutHost();
    fireEvent.press(screen.getByTestId('open'));
    fireEvent.press(screen.getByTestId('open'));
    expect(screen.getByTestId('count')).toHaveTextContent('2');
    fireEvent.press(screen.getAllByTestId('close')[1]!);
    expect(screen.getByTestId('count')).toHaveTextContent('1');
    fireEvent.press(screen.getByTestId('popAll'));
    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });

  it('exposes id, index and isTop through useSheet', () => {
    function Inner() {
      const { id, index, isTop } = useSheet();
      return <Text testID="meta">{`${id}:${index}:${isTop}`}</Text>;
    }
    function Opener() {
      const sheets = useSheets();
      return (
        <Pressable
          testID="go"
          onPress={() => sheets.push({ render: () => <Inner /> })}
        >
          <Text>go</Text>
        </Pressable>
      );
    }
    render(
      <Providers>
        <Opener />
      </Providers>
    );
    layoutHost();
    fireEvent.press(screen.getByTestId('go'));
    fireEvent.press(screen.getByTestId('go'));
    const metas = screen.getAllByTestId('meta').map((m) => m.props.children);
    expect(metas).toEqual(['sheet-1:0:false', 'sheet-2:1:true']);
  });

  it('throws when useSheets is used outside the provider', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    let caught: unknown;
    class Boundary extends React.Component<
      { children: React.ReactNode },
      { failed: boolean }
    > {
      state = { failed: false };
      static getDerivedStateFromError() {
        return { failed: true };
      }
      componentDidCatch(error: unknown) {
        caught = error;
      }
      render() {
        return this.state.failed ? null : this.props.children;
      }
    }
    render(
      <Boundary>
        <Trigger />
      </Boundary>
    );
    expect(String(caught)).toMatch(/inside <SheetProvider>/);
    spy.mockRestore();
  });
});
