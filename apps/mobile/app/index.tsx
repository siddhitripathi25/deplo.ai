/**
 * apps/mobile/app/index.tsx
 *
 * Root index redirects directly to the main bottom-tab navigation experience.
 * The Welcome & Diagnostics screen remains accessible at /welcome.
 */

import { Redirect } from 'expo-router';

export default function Index() {
  return <Redirect href="/(tabs)" />;
}
