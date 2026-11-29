/**
 * apps/mobile/app/(tabs)/monitoring.tsx
 *
 * Monitoring Tab Placeholder.
 * Real-time uptime checks and latency metrics will be built in upcoming phases.
 */

import React from 'react';
import { AppHeader, EmptyState, ScreenContainer } from '../../components';

export default function MonitoringScreen() {
  return (
    <ScreenContainer>
      <AppHeader title="Monitoring" subtitle="Global uptime & synthetic edge checks" />
      <EmptyState
        icon="activity"
        title="Uptime Telemetry"
        description="Live endpoint health checks, response latency graphs, and SSL expiration monitors are scheduled for upcoming phases."
      />
    </ScreenContainer>
  );
}
