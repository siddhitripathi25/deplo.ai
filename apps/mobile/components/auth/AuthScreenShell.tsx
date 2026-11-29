/**
 * apps/mobile/components/auth/AuthScreenShell.tsx
 *
 * Shared visual shell for Sign in, Sign up, and password-change screens.
 * Reuses the existing deplo.ai card, badge, and spacing system.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '../Badge';
import { Card } from '../Card';
import { ScreenContainer } from '../ScreenContainer';
import { BorderRadius, Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useThemedStyles } from '../../hooks/useThemedStyles';

interface AuthScreenShellProps {
  badge: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const AuthScreenShell: React.FC<AuthScreenShellProps> = ({
  badge,
  title,
  subtitle,
  children,
  footer,
}) => {
  const styles = useThemedStyles(createStyles);

  return (
    <ScreenContainer contentContainerStyle={styles.content}>
      <View style={styles.brandRow}>
        <View style={styles.logo}>
          <Text style={styles.logoSymbol}>⚡</Text>
        </View>
        <Text style={styles.brand}>
          deplo<Text style={styles.brandAccent}>.ai</Text>
        </Text>
      </View>

      <View style={styles.hero}>
        <Badge label={badge} variant="accent" />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      <Card variant="elevated" style={styles.card}>
        {children}
      </Card>

      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </ScreenContainer>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.xl,
      paddingTop: Spacing.xl,
      justifyContent: 'center',
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: Spacing.xxl,
    },
    logo: {
      width: 34,
      height: 34,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(59, 130, 246, 0.15)',
      borderWidth: 1,
      borderColor: 'rgba(59, 130, 246, 0.3)',
      marginRight: Spacing.sm + 2,
    },
    logoSymbol: {
      fontSize: 17,
    },
    brand: {
      fontSize: Typography.fontSizes.xl,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: Typography.letterSpacing.tight,
    },
    brandAccent: {
      color: colors.blue500,
    },
    hero: {
      marginBottom: Spacing.xl,
    },
    title: {
      marginTop: Spacing.md,
      fontSize: Typography.fontSizes.xxl,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: Typography.letterSpacing.tight,
    },
    subtitle: {
      marginTop: Spacing.sm,
      fontSize: Typography.fontSizes.base,
      color: colors.gray300,
      lineHeight: 22,
    },
    card: {
      backgroundColor: colors.gray850,
      borderColor: colors.gray750,
    },
    footer: {
      alignItems: 'center',
      marginTop: Spacing.xl,
      gap: Spacing.sm,
    },
  });
