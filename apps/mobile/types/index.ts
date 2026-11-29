/**
 * apps/mobile/types/index.ts
 *
 * Centralized TypeScript type definitions for deplo.ai Mobile.
 */

export * from './alerts';
export * from './dashboard';
export * from './deployment';
export * from './integrations';
export * from './monitoring';
export * from './profile';
export * from './project';
export * from './resources';

// API Response Wrappers
export interface ApiResponse<T> {
  data: T;
  error?: string;
  statusCode: number;
}
