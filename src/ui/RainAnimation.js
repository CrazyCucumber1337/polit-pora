import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';

export default function RainAnimation({ trigger }) {
  // A new key restarts the effect even if the previous rain is still falling.
  return trigger > 0 ? <Rain key={trigger} /> : null;
}

function Rain() {
  const size = useWindowDimensions();
  const progress = useRef(new Animated.Value(0)).current;
  const [finished, setFinished] = useState(false);

  const drops = useMemo(() => Array.from({ length: 65 }, (_, i) => ({
    x: (i + Math.random()) / 65,
    delay: Math.random() * 0.45,
    length: 15 + Math.random() * 25,
    opacity: 0.45 + Math.random() * 0.45,
  })), []);

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 2400,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    animation.start(({ finished: completed }) => {
      if (completed) setFinished(true);
    });
    return () => animation.stop();
  }, [progress]);

  if (finished) return null;

  return (
    <View
      pointerEvents="none"
      collapsable={false}
      style={s.overlay}
    >
      {drops.map((drop, index) => {
        const end = drop.delay + 0.52;
        return (
          <Animated.View
            key={index}
            style={[
              s.drop,
              {
                left: drop.x * size.width,
                height: drop.length,
                opacity: progress.interpolate({
                  inputRange: [0, drop.delay + 0.001, drop.delay + 0.04, end - 0.07, end, 1],
                  outputRange: [0, 0, drop.opacity, drop.opacity, 0, 0],
                  extrapolate: 'clamp',
                }),
                transform: [
                  { translateY: progress.interpolate({
                    inputRange: [drop.delay, end],
                    outputRange: [-45, size.height + 45],
                    extrapolate: 'clamp',
                  }) },
                  { rotate: '12deg' },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1000,
    overflow: 'hidden',
  },
  drop: {
    position: 'absolute',
    top: 0,
    width: 4,
    borderRadius: 10,
    backgroundColor: '#378BD2',
  },
});
