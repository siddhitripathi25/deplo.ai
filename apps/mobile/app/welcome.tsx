/**
 * apps/mobile/app/index.tsx
 *
 * Welcome & Diagnostic Screen for deplo.ai.
 *
 * Design Direction:
 * - Developer-first SaaS aesthetic (Linear / Vercel style)
 * - Wordmark: deplo.ai
 * - Tagline: "Your deployments. Always in control."
 * - Live deployment pipeline graphic
 * - Real-time backend connectivity telemetry (GET /api/health)
 * - Safe area handling and smooth entrance animation
 */

import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DeploymentGraphic } from '../components/DeploymentGraphic';
import { StatusIndicator } from '../components/StatusIndicator';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { useBackendHealth } from '../hooks/useBackendHealth';

export default function WelcomeScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { status, data, isLoading, checkHealth } = useBackendHealth();
  const { user } = useAuth();
  const [continuePressed, setContinuePressed] = useState(false);

  // Entrance animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleContinue = () => {
    setContinuePressed(true);
    router.replace(user ? '/(tabs)' : '/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View
          style={[
            styles.animatedContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Top Brand Nav */}
          <View style={styles.topBar}>
            <View style={styles.brandGroup}>
              <View style={styles.logoIconContainer}>
                <Text style={styles.logoSymbol}>⚡</Text>
              </View>
              <Text style={styles.brandTitle}>
                deplo<Text style={styles.brandAi}>.ai</Text>
              </Text>
            </View>
            <Badge label="BETA v1.0" variant="accent" />
          </View>

          {/* Hero Header */}
          <View style={styles.heroSection}>
            <Text style={styles.tagline}>
              Your deployments.{'\n'}
              <Text style={styles.taglineHighlight}>Always in control.</Text>
            </Text>
            <Text style={styles.subtitle}>
              Monitor build logs, track global uptime, and retry failed production deployments in
              real-time right from your pocket.
            </Text>
          </View>

          {/* Visual Deployment Graphic */}
          <DeploymentGraphic />

          {/* Live Backend Telemetry & Diagnostic Card */}
          <Card style={styles.telemetryCard}>
            <View style={styles.telemetryHeader}>
              <View style={styles.statusRow}>
                <StatusIndicator
                  status={
                    status === 'connected'
                      ? 'connected'
                      : status === 'checking'
                        ? 'checking'
                        : 'unavailable'
                  }
                  size={10}
                />
                <Text style={styles.telemetryTitle}>
                  {status === 'connected'
                    ? 'Backend connected.'
                    : status === 'checking'
                      ? 'Checking connection...'
                      : 'Backend unavailable.'}
                </Text>
              </View>
              {data?.latencyMs !== undefined && status === 'connected' && (
                <Text style={styles.latencyText}>{data.latencyMs}ms</Text>
              )}
            </View>

            {status === 'connected' ? (
              <View style={styles.connectionDetails}>
                <Text style={styles.connectionMessage}>{data?.message}</Text>
                <View style={styles.detailsRow}>
                  <Text style={styles.detailLabel}>PostgreSQL:</Text>
                  <Text style={styles.detailValue}>
                    {data?.database === 'connected' ? 'Connected' : 'Pending'}
                  </Text>
                  <Text style={styles.detailDivider}>•</Text>
                  <Text style={styles.detailLabel}>Verified:</Text>
                  <Text style={styles.detailValue}>{data?.timestamp}</Text>
                </View>
              </View>
            ) : status === 'checking' ? (
              <Text style={styles.checkingMessage}>
                Pinging REST API health diagnostic (GET /api/health)...
              </Text>
            ) : (
              <View style={styles.unavailableDetails}>
                <Text style={styles.errorMessage}>
                  {data?.message || 'Unable to connect to the deplo.ai API server.'}
                </Text>
                <Text style={styles.diagnosticHint}>
                  Make sure the backend is running (`npm run dev:api`). For physical devices, ensure
                  your LAN IP is configured.
                </Text>
                <Button
                  title="Retry Connection"
                  size="sm"
                  variant="outline"
                  onPress={checkHealth}
                  loading={isLoading}
                  style={styles.retryButton}
                />
              </View>
            )}
          </Card>

          {/* Primary Action Button */}
          <View style={styles.actionContainer}>
            <Button
              title={continuePressed ? 'Entering Control Center...' : 'Get Started'}
              size="lg"
              variant="primary"
              onPress={handleContinue}
              loading={continuePressed}
              style={styles.ctaButton}
            />
            <Text style={styles.footnote}>
              Phase 1 · Project Setup, Engine & Architecture Verified
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.gray900,
    },
    scrollContent: {
      paddingHorizontal: Spacing.xl,
      paddingTop: Spacing.md,
      paddingBottom: Spacing.xxxl,
    },
    animatedContainer: {
      width: '100%',
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.xl,
    },
    brandGroup: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    logoIconContainer: {
      width: 32,
      height: 32,
      borderRadius: BorderRadius.md,
      backgroundColor: 'rgba(59, 130, 246, 0.15)',
      borderWidth: 1,
      borderColor: 'rgba(59, 130, 246, 0.3)',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: Spacing.sm + 2,
    },
    logoSymbol: {
      fontSize: 16,
    },
    brandTitle: {
      fontSize: Typography.fontSizes.xl,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: Typography.letterSpacing.tight,
    },
    brandAi: {
      color: colors.blue500,
    },
    heroSection: {
      marginBottom: Spacing.sm,
    },
    tagline: {
      fontSize: Typography.fontSizes.display - 6,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: -1,
      lineHeight: 38,
      marginBottom: Spacing.md,
    },
    taglineHighlight: {
      color: colors.blue400,
    },
    subtitle: {
      fontSize: Typography.fontSizes.base,
      color: colors.gray300,
      lineHeight: 22,
      letterSpacing: 0.2,
    },
    telemetryCard: {
      backgroundColor: colors.gray850,
      borderColor: colors.gray800,
      marginBottom: Spacing.xl,
    },
    telemetryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    telemetryTitle: {
      fontSize: Typography.fontSizes.sm + 1,
      fontWeight: '700',
      color: colors.text,
    },
    latencyText: {
      fontSize: Typography.fontSizes.xs,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
      color: colors.emerald400,
      fontWeight: '600',
    },
    connectionDetails: {
      marginTop: Spacing.sm,
      paddingTop: Spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.gray800,
    },
    connectionMessage: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray300,
      marginBottom: 4,
    },
    detailsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    detailLabel: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
    },
    detailValue: {
      fontSize: Typography.fontSizes.xs,
      color: colors.emerald400,
      fontWeight: '600',
    },
    detailDivider: {
      color: colors.gray700,
      fontSize: Typography.fontSizes.xs,
    },
    checkingMessage: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray400,
      marginTop: Spacing.sm,
      fontStyle: 'italic',
    },
    unavailableDetails: {
      marginTop: Spacing.sm,
      paddingTop: Spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.gray800,
    },
    errorMessage: {
      fontSize: Typography.fontSizes.xs + 1,
      color: colors.red400,
      marginBottom: 4,
    },
    diagnosticHint: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      lineHeight: 16,
      marginBottom: Spacing.md,
    },
    retryButton: {
      alignSelf: 'flex-start',
    },
    actionContainer: {
      alignItems: 'center',
      marginTop: Spacing.sm,
    },
    ctaButton: {
      width: '100%',
      marginBottom: Spacing.md,
    },
    footnote: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      textAlign: 'center',
      letterSpacing: 0.3,
    },
  });
