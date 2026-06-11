import React, { useRef, ReactNode } from 'react';
import { Pressable, Animated, ViewStyle, StyleProp } from 'react-native';

interface Props {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  disabled?: boolean;
}

/**
 * Drop-in replacement for TouchableOpacity with "pressed down" effect:
 * - Scale down to 0.96
 * - Opacity drops to 0.8
 * - Spring animation for natural feel
 */
export function PressButton({ onPress, style, children, disabled }: Props) {
  const anim = useRef(new Animated.Value(1)).current;
  const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

  const pressIn = () => {
    Animated.spring(anim, { toValue: 0.96, useNativeDriver: true, speed: 50, bounciness: 2 }).start();
  };

  const pressOut = () => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 4 }).start();
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      disabled={disabled}
      style={[
        style,
        {
          transform: [{ scale: anim }],
          opacity: anim.interpolate({ inputRange: [0.96, 1], outputRange: [0.8, 1] }),
        },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}
