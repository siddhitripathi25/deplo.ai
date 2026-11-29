/**
 * apps/mobile/components/ScreenContainer.tsx
 *
 * Base container for screens. Handles SafeArea, dark theme background,
 * and optional scrollable layout with pull-to-refresh.
 */
import { useAppTheme } from '../context/ThemeContext';

import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Spacing, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';

interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  scrollable = true,
  refreshing = false,
  onRefresh,
  style,
  contentContainerStyle,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={[styles.safeArea, style]} edges={['top', 'left', 'right']}>
      {scrollable ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.blue400}
                colors={[colors.blue500]}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fixedContainer, contentContainerStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.gray900,
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: Spacing.base,
      paddingTop: Spacing.sm,
      paddingBottom: Spacing.xxxl + 20, // Extra padding for bottom tab bar clearance
    },
    fixedContainer: {
      flex: 1,
      paddingHorizontal: Spacing.base,
    },
  });
