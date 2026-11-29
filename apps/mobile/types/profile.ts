/**
 * apps/mobile/types/profile.ts
 *
 * Types for the local Profile and Settings preview data.
 * These describe placeholders only and do not map to a backend schema.
 */

export interface ProfileUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  plan: string;
  role: string;
  memberSince: string;
  location: string;
}

export type ConnectedAccountIcon = 'github' | 'cloud';

export interface ConnectedAccount {
  id: string;
  name: string;
  description: string;
  status: 'placeholder' | 'connected';
  icon: ConnectedAccountIcon;
}

export interface AppInfo {
  version: string;
  build: string;
  environment: string;
  dataMode: string;
}
