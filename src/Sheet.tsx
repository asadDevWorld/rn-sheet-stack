import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import {
  GestureDetector,
  useNativeGesture,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  ReduceMotion,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { SheetInstanceContext, type SheetInstance } from './context';
import type { SheetEntry, SheetId, SheetRenderContext } from './types';
import { pickSnapTarget, resolveSnapHeights, rubberBand } from './utils/snap';

export const HANDLE_HEIGHT = 24;
const NO_HANDLE_HEIGHT = 8;
/** Extra background below the sheet so a rubber-band pull never shows a gap. */
const OVERSHOOT = 160;
const ACTIVATE_DISTANCE = 6;

const OPEN_SPRING = {
  damping: 34,
  stiffness: 340,
  mass: 1,
  reduceMotion: ReduceMotion.System,
};
const CLOSE_SPRING = {
  damping: 40,
  stiffness: 420,
  mass: 1,
  overshootClamping: true,
  reduceMotion: ReduceMotion.System,
};

interface Props {
  entry: SheetEntry;
  index: number;
  depth: number;
  isTop: boolean;
  containerHeight: number;
  topInset: number;
  bottomInset: number;
  keyboardHeight: SharedValue<number>;
  onClosed: (id: SheetId) => void;
  requestDismiss: (id: SheetId) => void;
}

export function Sheet({
  entry,
  index,
  depth,
  isTop,
  containerHeight,
  topInset,
  bottomInset,
  keyboardHeight,
  onClosed,
  requestDismiss,
}: Props) {
  const { options } = entry;
  const handleHeight = options.handle ? HANDLE_HEIGHT : NO_HANDLE_HEIGHT;
  const needsMeasure = options.snapPoints.includes('auto');
  const [contentHeight, setContentHeight] = useState(0);
  const [measured, setMeasured] = useState(!needsMeasure);
  const maxHeight = Math.max(0, containerHeight - topInset);

  const snapHeights = useMemo(
    () =>
      resolveSnapHeights(
        options.snapPoints,
        containerHeight,
        maxHeight,
        contentHeight + handleHeight + bottomInset
      ),
    [
      options.snapPoints,
      containerHeight,
      maxHeight,
      contentHeight,
      handleHeight,
      bottomInset,
    ]
  );
  const maxSnapHeight = snapHeights[snapHeights.length - 1] ?? 0;
  const closedY = containerHeight;
  const snapYs = useMemo(
    () => snapHeights.map((h) => containerHeight - h),
    [snapHeights, containerHeight]
  );
  const lowestY = snapYs[0] ?? closedY;
  const topY = snapYs[snapYs.length - 1] ?? closedY;
  const ready = containerHeight > 0 && measured;
  const isOpen = entry.status === 'open';

  const y = useSharedValue(closedY);
  const depthSv = useSharedValue(depth);
  const dragStartY = useSharedValue(0);
  const moved = useSharedValue(false);
  const dragging = useSharedValue(false);
  const scrollY = useSharedValue(0);
  const hasScroll = useSharedValue(false);
  const snapYsSv = useSharedValue<number[]>(snapYs);
  const topYSv = useSharedValue(topY);
  const lowestYSv = useSharedValue(lowestY);
  const closedYSv = useSharedValue(closedY);
  const dismissibleSv = useSharedValue(options.dismissible);
  const currentSnap = useSharedValue(options.initialSnap);
  const opened = useRef(false);
  const closing = useRef(false);

  useEffect(() => {
    snapYsSv.value = snapYs;
    topYSv.value = topY;
    lowestYSv.value = lowestY;
    closedYSv.value = closedY;
    dismissibleSv.value = options.dismissible;
  }, [
    snapYs,
    topY,
    lowestY,
    closedY,
    options.dismissible,
    snapYsSv,
    topYSv,
    lowestYSv,
    closedYSv,
    dismissibleSv,
  ]);

  const onSnapRef = useRef(options.onSnap);
  onSnapRef.current = options.onSnap;
  const notifySnap = useCallback((snapIndex: number) => {
    onSnapRef.current?.(snapIndex);
  }, []);

  // Open on first ready render, then keep the sheet on its snap point if the points change.
  useEffect(() => {
    if (!ready || !isOpen) {
      return;
    }
    if (!opened.current) {
      opened.current = true;
      const initial = options.initialSnap;
      currentSnap.value = initial;
      y.value = withSpring(
        snapYs[initial] ?? lowestY,
        OPEN_SPRING,
        (finished) => {
          if (finished) {
            runOnJS(notifySnap)(initial);
          }
        }
      );
      return;
    }
    if (dragging.value) {
      return;
    }
    const snapIndex = Math.min(currentSnap.value, snapYs.length - 1);
    y.value = withSpring(snapYs[snapIndex] ?? lowestY, OPEN_SPRING);
  }, [
    ready,
    isOpen,
    snapYs,
    lowestY,
    options.initialSnap,
    y,
    currentSnap,
    dragging,
    notifySnap,
  ]);

  // Close when the provider marks the entry as closing.
  useEffect(() => {
    if (isOpen || closing.current) {
      return;
    }
    closing.current = true;
    const finish = () => {
      onClosed(entry.id);
      options.onDismiss?.();
    };
    y.value = withSpring(closedY, CLOSE_SPRING, () => {
      runOnJS(finish)();
    });
  }, [isOpen, closedY, entry.id, options, onClosed, y]);

  useEffect(() => {
    depthSv.value = withSpring(depth, OPEN_SPRING);
  }, [depth, depthSv]);

  const scrollGesture = useNativeGesture();

  const pan = usePanGesture({
    enabled: ready && isOpen,
    activeOffsetY: [-ACTIVATE_DISTANCE, ACTIVATE_DISTANCE],
    simultaneousWith: scrollGesture,
    onBegin: () => {
      'worklet';
      cancelAnimation(y);
      dragStartY.value = y.value;
      moved.value = false;
      dragging.value = true;
    },
    onUpdate: (e) => {
      'worklet';
      // The scroll view owns the gesture while it has content scrolled away from the top.
      if (hasScroll.value && !moved.value && scrollY.value > 0.5) {
        dragStartY.value = y.value - e.translationY;
        return;
      }
      let next = dragStartY.value + e.translationY;
      if (next < topYSv.value) {
        if (hasScroll.value && !moved.value) {
          // At the top with a scroll view: an upward drag scrolls content instead.
          dragStartY.value = y.value - e.translationY;
          return;
        }
        next = topYSv.value - rubberBand(topYSv.value - next, containerHeight);
      }
      if (!dismissibleSv.value && next > lowestYSv.value) {
        next =
          lowestYSv.value +
          rubberBand(next - lowestYSv.value, containerHeight, 0.3);
      }
      if (Math.abs(next - y.value) > 0.01) {
        moved.value = true;
      }
      y.value = next;
    },
    onDeactivate: (e) => {
      'worklet';
      dragging.value = false;
      if (!moved.value) {
        return;
      }
      const target = pickSnapTarget({
        y: y.value,
        velocityY: e.velocityY,
        snapYs: snapYsSv.value,
        closedY: closedYSv.value,
        dismissible: dismissibleSv.value,
      });
      if (target.index === -1) {
        y.value = withSpring(closedYSv.value, CLOSE_SPRING);
        runOnJS(requestDismiss)(entry.id);
        return;
      }
      currentSnap.value = target.index;
      y.value = withSpring(
        target.y,
        { ...OPEN_SPRING, velocity: e.velocityY },
        (finished) => {
          if (finished) {
            runOnJS(notifySnap)(target.index);
          }
        }
      );
    },
    onFinalize: () => {
      'worklet';
      dragging.value = false;
    },
  });

  const keyboardPadding = options.keyboardBehavior === 'padding';
  const { stackOffset, stackScale } = options;

  const sheetStyle = useAnimatedStyle(() => {
    const d = depthSv.value;
    const progress = interpolate(
      y.value,
      [closedY, lowestY],
      [0, 1],
      Extrapolation.CLAMP
    );
    const lift = keyboardPadding ? keyboardHeight.value * progress : 0;
    const base = Math.max(topInset, y.value - lift);
    return {
      height: maxSnapHeight + OVERSHOOT,
      opacity: d > 2.5 ? 0 : 1,
      transform: [
        { translateY: base - stackOffset * d },
        { scale: Math.pow(stackScale, d) },
      ],
    };
  });

  const dimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      depthSv.value,
      [0, 1, 2],
      [0, 0.18, 0.3],
      Extrapolation.CLAMP
    ),
  }));

  const onContentLayout = useCallback((e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    setContentHeight((prev) => (prev === h ? prev : h));
    setMeasured(true);
  }, []);

  const contentStyle: ViewStyle = needsMeasure
    ? { maxHeight: Math.max(0, maxHeight - handleHeight - bottomInset) }
    : { height: Math.max(0, maxSnapHeight - handleHeight - bottomInset) };

  const renderContext = useMemo<SheetRenderContext>(
    () => ({
      id: entry.id,
      index,
      isTop,
      dismiss: () => requestDismiss(entry.id),
    }),
    [entry.id, index, isTop, requestDismiss]
  );

  const instance = useMemo<SheetInstance>(
    () => ({
      ...renderContext,
      y,
      topY: topYSv,
      scrollY,
      hasScroll,
      scrollGesture,
    }),
    [renderContext, y, topYSv, scrollY, hasScroll, scrollGesture]
  );

  return (
    <SheetInstanceContext.Provider value={instance}>
      <GestureDetector gesture={pan}>
        <Animated.View
          style={[
            styles.sheet,
            { paddingBottom: bottomInset + OVERSHOOT },
            options.style,
            sheetStyle,
          ]}
          accessibilityViewIsModal={isTop}
          importantForAccessibility={isTop ? 'yes' : 'no-hide-descendants'}
        >
          {options.handle ? (
            <View style={styles.handleRow}>
              <View style={styles.handle} />
            </View>
          ) : (
            <View style={styles.noHandle} />
          )}
          <View
            style={contentStyle}
            onLayout={needsMeasure ? onContentLayout : undefined}
          >
            {options.render(renderContext)}
          </View>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.dim, dimStyle]}
          />
        </Animated.View>
      </GestureDetector>
    </SheetInstanceContext.Provider>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    transformOrigin: 'top center',
  },
  handleRow: {
    height: HANDLE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  noHandle: { height: NO_HANDLE_HEIGHT },
  dim: { backgroundColor: '#000' },
});
