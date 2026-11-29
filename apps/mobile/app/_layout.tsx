/**
 * apps/mobile/app/_layout.tsx
 *
 * Root Stack Navigator for deplo.ai Mobile.
 * Coordinates the main (tabs) interface, deployment detail stack, and /welcome diagnostics.
 * App-wide in-memory providers are mounted here so every route can read theme,
 * alert, and preference state.
 */

import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { AppHeader, ErrorState, ScreenContainer } from '../components';
import { AppProviders, useAppTheme } from '../context';

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <AppProviders>
      <ScreenContainer>
        <AppHeader title="Something went wrong" subtitle="This screen could not be rendered" />
        <ErrorState
          title="Unable to load this screen"
          message={error.message || 'An unexpected error occurred in the mobile preview.'}
          onRetry={retry}
        />
      </ScreenContainer>
    </AppProviders>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}

function RootNavigator() {
  const { colors, isDark } = useAppTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.gray900,
          },
          animation: 'fade_from_bottom',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="welcome"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="deployment/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="deployments/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="project/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="monitoring/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
      </Stack>
    </>
  );
}
