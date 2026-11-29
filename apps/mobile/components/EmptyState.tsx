/**
 * apps/mobile/components/EmptyState.tsx
 *
 * Developer-focused empty state placeholder.
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  description: string;
  actionTitle?: string;
  onActionPress?: () => void;
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'inbox',
  title,
  description,
  actionTitle,
  onActionPress,
  style,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        <Feather name={icon} size={24} color={colors.blue400} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {actionTitle && onActionPress && (
        <Button
          title={actionTitle}
          size="sm"
          variant="outline"
          onPress={onActionPress}
          style={styles.actionBtn}
        />
      )}
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: Spacing.xxxl,
      paddingHorizontal: Spacing.lg,
      backgroundColor: colors.gray850,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: colors.gray750,
      marginVertical: Spacing.md,
    },
    iconCircle: {
      width: 48,
      height: 48,
      borderRadius: BorderRadius.full,
      backgroundColor: 'rgba(59, 130, 246, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(59, 130, 246, 0.25)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.md,
    },
    title: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 6,
      textAlign: 'center',
    },
    description: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray400,
      textAlign: 'center',
      lineHeight: 20,
      marginBottom: Spacing.md,
    },
    actionBtn: {
      marginTop: Spacing.xs,
    },
  });
