/**
 * apps/mobile/app/index.tsx
 *
 * Auth-aware root entry. Authenticated users land on the tab control center;
 * everyone else is sent to sign-in. The welcome diagnostics screen remains
 * available at /welcome.
 */

import { Redirect } from 'expo-router';
import React from 'react';
import { useAuth } from '../context';

export default function Index() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  return <Redirect href={user ? '/(tabs)' : '/login'} />;
}
