/**
 * src/services/database-health.service.ts
 *
 * Reusable PostgreSQL connectivity check backed by the existing Prisma client.
 * Failures are logged server-side but never returned to API clients.
 */

import { prisma } from '../config/prisma';
import { DatabaseStatus } from '../types/api';
import { logError } from '../utils/logger';

export async function checkDatabaseHealth(): Promise<DatabaseStatus> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return 'connected';
  } catch (error) {
    logError('DatabaseHealth', 'Connectivity check failed', error);
    return 'unavailable';
  }
}
