/**
 * src/config/database.ts
 *
 * Database lifecycle helpers. Startup attempts to connect, but a temporary
 * database outage must not prevent the HTTP API from starting.
 */

import { checkDatabaseHealth } from '../services/database-health.service';
import { DatabaseStatus } from '../types/api';
import { logError } from '../utils/logger';
import { prisma } from './prisma';

export async function initializeDatabase(): Promise<DatabaseStatus> {
  try {
    await prisma.$connect();
    return await checkDatabaseHealth();
  } catch (error) {
    logError('Database', 'Initialization failed', error);
    return 'unavailable';
  }
}

export async function disconnectDatabase(): Promise<void> {
  try {
    await prisma.$disconnect();
  } catch (error) {
    logError('Database', 'Disconnect failed', error);
  }
}
