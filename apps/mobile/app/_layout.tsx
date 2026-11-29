/**
 * apps/mobile/app/_layout.tsx
 *
 * Root Layout for deplo.ai Mobile.
 * Configures the dark theme navigation stack and light device status bar.
 */

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Palette } from '../constants/theme';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: Palette.gray900,
          },
          animation: 'fade',
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: 'Welcome',
          }}
        />
      </Stack>
    </>
  );
}
