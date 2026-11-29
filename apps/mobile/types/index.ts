/**
 * apps/mobile/types/index.ts
 *
 * Centralized TypeScript type definitions for deplo.ai Mobile.
 */

export * from './deployment';
export * from './project';
export * from './dashboard';

// API Response Wrappers
export interface ApiResponse<T> {
  data: T;
  error?: string;
  statusCode: number;
}
