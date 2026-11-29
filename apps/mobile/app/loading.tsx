/**
 * apps/mobile/app/loading.tsx
 *
 * Themed route-level loading fallback used by Expo Router while a screen's
 * JavaScript/bundle is being prepared. Data screens also expose pull-to-refresh
 * indicators for local mock refreshes.
 */

import React from 'react';
import { AppHeader, LoadingState, ScreenContainer } from '../components';

export default function Loading() {
  return (
    <ScreenContainer>
      <AppHeader title="Loading" subtitle="Preparing your deplo.ai workspace" />
      <LoadingState message="Loading workspace data..." />
    </ScreenContainer>
  );
}
