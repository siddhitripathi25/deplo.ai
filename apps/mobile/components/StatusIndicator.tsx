/**
 * apps/mobile/components/StatusIndicator.tsx
 *
 * Animated pulsing status indicator dot.
 * Used for live deployment health, server connection, and uptime telemetry.
 */
import { useAppTheme } from '../context/ThemeContext';

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';

export type StatusType = 'connected' | 'checking' | 'unavailable' | 'error' | 'idle';

interface StatusIndicatorProps {
  status: StatusType;
  size?: number;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status, size = 10 }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (status === 'connected' || status === 'checking') {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.6,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
      return () => animation.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [status, pulseAnim]);

  const getColor = () => {
    switch (status) {
      case 'connected':
        return colors.emerald500;
      case 'checking':
        return colors.blue400;
      case 'unavailable':
      case 'error':
        return colors.red500;
      default:
        return colors.gray600;
    }
  };

  const color = getColor();

  return (
    <View style={[styles.container, { width: size * 2, height: size * 2 }]}>
      {(status === 'connected' || status === 'checking') && (
        <Animated.View
          style={[
            styles.pulseRing,
            {
              width: size * 1.8,
              height: size * 1.8,
              borderRadius: (size * 1.8) / 2,
              backgroundColor: color,
              opacity: 0.35,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />
      )}
      <View
        style={[
          styles.coreDot,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          },
        ]}
      />
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    pulseRing: {
      position: 'absolute',
    },
    coreDot: {
      zIndex: 1,
    },
  });
