import { useContext, useEffect } from 'react';
import type { ScrollViewProps } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedProps,
  useAnimatedScrollHandler,
} from 'react-native-reanimated';
import { SheetInstanceContext } from './context';

/**
 * A ScrollView that hands the drag to the sheet when its content is at the top,
 * so a downward drag collapses or dismisses the sheet instead of bouncing.
 */
export function SheetScrollView(props: ScrollViewProps) {
  const instance = useContext(SheetInstanceContext);
  if (!instance) {
    throw new Error('SheetScrollView must be used inside a sheet.');
  }
  const { hasScroll, scrollY, y, topY, scrollGesture } = instance;

  useEffect(() => {
    hasScroll.value = true;
    return () => {
      hasScroll.value = false;
    };
  }, [hasScroll]);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const animatedProps = useAnimatedProps(() => ({
    scrollEnabled: y.value <= topY.value + 0.5,
  }));

  return (
    <GestureDetector gesture={scrollGesture}>
      <Animated.ScrollView
        bounces={false}
        overScrollMode="never"
        {...props}
        onScroll={onScroll}
        scrollEventThrottle={16}
        animatedProps={animatedProps}
      />
    </GestureDetector>
  );
}
