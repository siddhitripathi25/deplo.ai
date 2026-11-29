/**
 * apps/mobile/components/FilterTabs.tsx
 *
 * Horizontal pill tabs for filtering lists with count badges.
 */

import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';

export interface FilterTabOption<T extends string = string> {
  id: T;
  label: string;
  count?: number;
}

interface FilterTabsProps<T extends string = string> {
  options: FilterTabOption<T>[];
  selectedId: T;
  onSelect: (id: T) => void;
  style?: ViewStyle;
}

export function FilterTabs<T extends string = string>({
  options,
  selectedId,
  onSelect,
  style,
}: FilterTabsProps<T>) {
  const styles = useThemedStyles(createStyles);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.scrollContent, style]}
    >
      {options.map((option) => {
        const isSelected = option.id === selectedId;
        return (
          <Pressable
            key={option.id}
            onPress={() => onSelect(option.id)}
            style={({ pressed }) => [
              styles.pill,
              isSelected ? styles.pillSelected : styles.pillUnselected,
              pressed && styles.pillPressed,
            ]}
          >
            <Text
              style={[styles.label, isSelected ? styles.labelSelected : styles.labelUnselected]}
            >
              {option.label}
            </Text>
            {option.count !== undefined && (
              <View
                style={[
                  styles.countBadge,
                  isSelected ? styles.countBadgeSelected : styles.countBadgeUnselected,
                ]}
              >
                <Text
                  style={[
                    styles.countText,
                    isSelected ? styles.countTextSelected : styles.countTextUnselected,
                  ]}
                >
                  {option.count}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    scrollContent: {
      flexDirection: 'row',
      gap: Spacing.xs + 2,
      paddingVertical: Spacing.xs,
      marginBottom: Spacing.md,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
      gap: 6,
    },
    pillSelected: {
      backgroundColor: 'rgba(59, 130, 246, 0.15)',
      borderColor: colors.blue500,
    },
    pillUnselected: {
      backgroundColor: colors.gray850,
      borderColor: colors.gray750,
    },
    pillPressed: {
      opacity: 0.8,
    },
    label: {
      fontSize: Typography.fontSizes.xs + 1,
      fontWeight: '600',
    },
    labelSelected: {
      color: colors.blue400,
    },
    labelUnselected: {
      color: colors.gray300,
    },
    countBadge: {
      paddingHorizontal: 5,
      paddingVertical: 1,
      borderRadius: BorderRadius.full,
    },
    countBadgeSelected: {
      backgroundColor: colors.blue500,
    },
    countBadgeUnselected: {
      backgroundColor: colors.gray750,
    },
    countText: {
      fontSize: 10,
      fontWeight: '700',
    },
    countTextSelected: {
      color: colors.onAccent,
    },
    countTextUnselected: {
      color: colors.gray400,
    },
  });
