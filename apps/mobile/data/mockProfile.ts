/**
 * apps/mobile/data/mockProfile.ts
 *
 * Local placeholder data for the Profile and Settings screen.
 * No real account, OAuth, billing, or device information is read.
 */

import { AppInfo, ConnectedAccount, ProfileUser } from '../types/profile';

export const mockProfileUser: ProfileUser = {
  id: 'usr_local_preview',
  name: 'Alex Rivers',
  email: 'alex@deplo.ai',
  initials: 'AR',
  plan: 'PRO PLAN',
  role: 'Workspace owner',
  memberSince: 'March 2025',
  location: 'San Francisco, CA',
};

export const mockConnectedAccounts: ConnectedAccount[] = [
  {
    id: 'github',
    name: 'GitHub',
    description: 'Link a repository to trigger deployments from git push.',
    status: 'placeholder',
    icon: 'github',
  },
  {
    id: 'vercel',
    name: 'Vercel',
    description: 'Import existing projects and deployment history later.',
    status: 'placeholder',
    icon: 'cloud',
  },
];

export const mockAppInfo: AppInfo = {
  version: '1.0.0',
  build: 'Phase 2 · Mobile preview',
  environment: 'Mock data / local state',
  dataMode: 'No backend writes',
};
