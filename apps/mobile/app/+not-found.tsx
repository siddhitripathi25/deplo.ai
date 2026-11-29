/**
 * apps/mobile/app/+not-found.tsx
 *
 * Themed fallback for unmatched routes (useful on web and deep links).
 * Native apps have no literal 404, but Expo Router still uses this screen for
 * paths that do not match any route in the app directory.
 */

import { useRouter } from 'expo-router';
import React from 'react';
import { AppHeader, EmptyState, ScreenContainer } from '../components';

export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <ScreenContainer>
      <AppHeader title="Page Not Found" subtitle="That route does not exist in this preview" />
      <EmptyState
        icon="compass"
        title="Nothing here yet"
        description="The link or deep link you followed did not match a screen in deplo.ai Mobile."
        actionTitle="Go to Home"
        onActionPress={() => router.replace('/(tabs)')}
      />
    </ScreenContainer>
  );
}
