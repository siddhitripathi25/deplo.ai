/**
 * apps/mobile/app/(tabs)/alerts.tsx
 *
 * Alerts Tab Placeholder.
 * Real-time push notification streams and failure alerts will be built in upcoming phases.
 */

import React from 'react';
import { AppHeader, EmptyState, ScreenContainer } from '../../components';

export default function AlertsScreen() {
  return (
    <ScreenContainer>
      <AppHeader title="Alerts" subtitle="Incident notifications & build failures" />
      <EmptyState
        icon="bell"
        title="Alert Center"
        description="Push notifications for failed builds, downtime incidents, and deployment approvals will be available here."
      />
    </ScreenContainer>
  );
}
