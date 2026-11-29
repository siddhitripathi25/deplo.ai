/**
 * apps/mobile/components/FilterTabs.tsx
 *
 * Horizontal pill tabs for filtering lists with count badges.
 */

import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '../constants/theme';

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
              style={[
                styles.label,
                isSelected ? styles.labelSelected : styles.labelUnselected,
              ]}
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

const styles = StyleSheet.create({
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
    borderColor: Palette.blue500,
  },
  pillUnselected: {
    backgroundColor: Palette.gray850,
    borderColor: Palette.gray750,
  },
  pillPressed: {
    opacity: 0.8,
  },
  label: {
    fontSize: Typography.fontSizes.xs + 1,
    fontWeight: '600',
  },
  labelSelected: {
    color: Palette.blue400,
  },
  labelUnselected: {
    color: Palette.gray300,
  },
  countBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: BorderRadius.full,
  },
  countBadgeSelected: {
    backgroundColor: Palette.blue500,
  },
  countBadgeUnselected: {
    backgroundColor: Palette.gray750,
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
  },
  countTextSelected: {
    color: Palette.white,
  },
  countTextUnselected: {
    color: Palette.gray400,
  },
});
