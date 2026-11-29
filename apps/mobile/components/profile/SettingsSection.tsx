/**
 * apps/mobile/components/profile/SettingsSection.tsx
 *
 * Reusable grouped settings section with heading, optional subtitle/footer,
 * and separated rows for Profile and Settings screens.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { CardContainer } from '../CardContainer';

interface SettingsSectionProps {
  title: string;
  subtitle?: string;
  footer?: string;
  children: React.ReactNode;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  title,
  subtitle,
  footer,
  children,
}) => {
  const styles = useThemedStyles(createStyles);
  const rows = React.Children.toArray(children);

  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      <CardContainer style={styles.card}>
        {rows.map((row, index) => (
          <React.Fragment key={index}>
            {index > 0 && <View style={styles.divider} />}
            {row}
          </React.Fragment>
        ))}
      </CardContainer>
      {footer && <Text style={styles.footer}>{footer}</Text>}
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    section: {
      marginBottom: Spacing.lg,
    },
    title: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '700',
      color: colors.gray300,
      letterSpacing: Typography.letterSpacing.wide,
      textTransform: 'uppercase',
      marginBottom: Spacing.xs,
    },
    subtitle: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      lineHeight: 16,
      marginBottom: Spacing.sm,
    },
    card: {
      paddingHorizontal: Spacing.base,
      paddingVertical: Spacing.xs,
      marginBottom: 0,
    },
    divider: {
      height: 1,
      backgroundColor: colors.gray750,
      marginLeft: 40,
    },
    footer: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      lineHeight: 16,
      marginTop: Spacing.sm,
    },
  });
