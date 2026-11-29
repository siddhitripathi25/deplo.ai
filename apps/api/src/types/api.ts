/** Shared API response and health-check types. */

export type DatabaseStatus = 'connected' | 'unavailable';
export type ApiEnvironment = 'development' | 'production' | 'test';

export interface HealthData {
  api: 'available';
  environment: ApiEnvironment;
  database: DatabaseStatus;
  timestamp: string;
}
