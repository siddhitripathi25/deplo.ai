/**
 * apps/mobile/app/(tabs)/projects.tsx
 *
 * Projects Tab Placeholder.
 * Full project management and provider syncing will be built in upcoming phases.
 */

import React from 'react';
import { AppHeader, EmptyState, ScreenContainer } from '../../components';

export default function ProjectsScreen() {
  return (
    <ScreenContainer>
      <AppHeader title="Projects" subtitle="Connected repositories & edge sites" />
      <EmptyState
        icon="folder"
        title="Projects Directory"
        description="Full project search, repository sync, and environment variable management are coming in the next phase."
      />
    </ScreenContainer>
  );
}
