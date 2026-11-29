/**
 * apps/mobile/components/profile/ToggleRow.tsx
 *
 * Reusable settings row with a controlled React Native Switch.
 * Colors follow the active app theme.
 */

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';

interface ToggleRowProps {
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

export const ToggleRow: React.FC<ToggleRowProps> = ({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
  disabled = false,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

  return (
    <View style={[styles.row, disabled && styles.disabled]}>
      {icon && (
        <View style={styles.iconBox}>
          <Feather name={icon} size={15} color={colors.blue400} />
        </View>
      )}
      <View style={styles.textGroup}>
        <Text style={styles.title}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.gray700, true: colors.blue500 }}
        thumbColor={colors.onAccent}
        ios_backgroundColor={colors.gray700}
        accessibilityLabel={title}
      />
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      gap: Spacing.sm + 2,
    },
    disabled: {
      opacity: 0.45,
    },
    iconBox: {
      width: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor: 'rgba(59, 130, 246, 0.12)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    textGroup: {
      flex: 1,
    },
    title: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '600',
      color: colors.text,
    },
    subtitle: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      marginTop: 2,
      lineHeight: 15,
    },
  });
