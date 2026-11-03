import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  Platform,
  StyleSheet,
  View,
  type KeyboardEvent,
  type LayoutChangeEvent,
} from 'react-native';
import {
  Easing,
  ReduceMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from './Backdrop';
import { ActionsContext, RemoveContext, StackContext } from './context';
import { Sheet } from './Sheet';
import type { SheetId } from './types';

const TOP_GAP = 8;

export function SheetHost() {
  const entries = useContext(StackContext);
  const actions = useContext(ActionsContext);
  const remove = useContext(RemoveContext);
  const insets = useSafeAreaInsets();
  const [containerHeight, setContainerHeight] = useState(0);
  const keyboardHeight = useSharedValue(0);
  const backdropOpacity = useSharedValue(0);

  const open = useMemo(
    () => entries.filter((e) => e.status === 'open'),
    [entries]
  );
  const top = open[open.length - 1];

  const dismiss = useCallback(
    (id: SheetId) => {
      actions?.dismiss(id);
    },
    [actions]
  );

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const animate = (to: number, e: KeyboardEvent | undefined) => {
      keyboardHeight.value = withTiming(to, {
        duration: e?.duration && e.duration > 0 ? e.duration : 220,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      });
    };
    const show = Keyboard.addListener(showEvent, (e) =>
      animate(e.endCoordinates.height, e)
    );
    const hide = Keyboard.addListener(hideEvent, (e) => animate(0, e));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [keyboardHeight]);

  useEffect(() => {
    backdropOpacity.value = withTiming(top ? top.options.backdropOpacity : 0, {
      duration: 240,
      reduceMotion: ReduceMotion.System,
    });
  }, [top, backdropOpacity]);

  useEffect(() => {
    if (!top) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (top.options.dismissible) {
        dismiss(top.id);
      }
      return true;
    });
    return () => sub.remove();
  }, [top, dismiss]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setContainerHeight(Math.round(e.nativeEvent.layout.height));
  }, []);

  const onBackdropPress = useCallback(() => {
    if (top?.options.dismissible) {
      dismiss(top.id);
    }
  }, [top, dismiss]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={entries.length > 0 ? 'box-none' : 'none'}
      onLayout={onLayout}
    >
      <Backdrop
        opacity={backdropOpacity}
        active={top !== undefined}
        onPress={onBackdropPress}
      />
      {containerHeight > 0 &&
        entries.map((entry, i) => {
          const openIndex = open.indexOf(entry);
          const depth = openIndex === -1 ? 0 : open.length - 1 - openIndex;
          return (
            <Sheet
              key={entry.id}
              entry={entry}
              index={openIndex === -1 ? i : openIndex}
              depth={depth}
              isTop={entry === top}
              containerHeight={containerHeight}
              topInset={insets.top + TOP_GAP}
              bottomInset={insets.bottom}
              keyboardHeight={keyboardHeight}
              onClosed={remove}
              requestDismiss={dismiss}
            />
          );
        })}
    </View>
  );
}
