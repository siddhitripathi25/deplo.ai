/**
 * apps/mobile/components/profile/SettingsRow.tsx
 *
 * Reusable tappable or informational row for grouped settings sections.
 */

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';

interface SettingsRowProps {
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

export const SettingsRow: React.FC<SettingsRowProps> = ({
  icon,
  title,
  subtitle,
  value,
  onPress,
  disabled = false,
  destructive = false,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const iconColor = destructive ? colors.red400 : colors.blue400;

  const content = (
    <>
      {icon && (
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: destructive ? 'rgba(239, 68, 68, 0.12)' : 'rgba(59, 130, 246, 0.12)',
            },
          ]}
        >
          <Feather name={icon} size={15} color={iconColor} />
        </View>
      )}
      <View style={styles.textGroup}>
        <Text style={[styles.title, destructive && styles.destructiveTitle]}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {value && <Text style={styles.value}>{value}</Text>}
      {onPress && <Feather name="chevron-right" size={16} color={colors.gray500} />}
    </>
  );

  const rowStyle = [styles.row, disabled && styles.disabled];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={title}
        style={({ pressed }) => [rowStyle, pressed && !disabled && styles.pressed]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={rowStyle}>{content}</View>;
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      gap: Spacing.sm + 2,
    },
    pressed: {
      opacity: 0.7,
    },
    disabled: {
      opacity: 0.45,
    },
    iconBox: {
      width: 30,
      height: 30,
      borderRadius: 8,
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
    destructiveTitle: {
      color: colors.red400,
    },
    subtitle: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      marginTop: 2,
      lineHeight: 15,
    },
    value: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      maxWidth: '45%',
      textAlign: 'right',
    },
  });
