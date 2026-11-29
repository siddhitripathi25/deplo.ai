/**
 * src/controllers/health.controller.ts
 *
 * Health-check controllers for both the legacy mobile endpoint and the new
 * versioned API. Database failures are reported as data, not thrown errors.
 */

import { Request, Response } from 'express';
import { env } from '../config/env';
import { checkDatabaseHealth } from '../services/database-health.service';
import { HealthData } from '../types/api';
import { sendSuccess } from '../utils/apiResponse';

async function buildHealthData(): Promise<HealthData> {
  const database = await checkDatabaseHealth();
  return {
    api: 'available',
    environment: env.nodeEnv,
    database,
    timestamp: new Date().toISOString(),
  };
}

/**
 * GET /api/health
 *
 * Legacy shape preserved for the existing mobile health service: top-level
 * `success`, `message`, and `database`. The versioned `data` envelope is also
 * included for consistency.
 */
export async function getHealth(_req: Request, res: Response): Promise<void> {
  const data = await buildHealthData();
  res.status(200).json({
    success: true,
    message: 'deplo.ai API is running',
    database: data.database,
    data,
  });
}

/**
 * GET /api/v1/health
 *
 * New canonical health response using the standard success envelope.
 */
export async function getV1Health(_req: Request, res: Response): Promise<void> {
  const data = await buildHealthData();
  sendSuccess(res, data, 'deplo.ai API is available');
}
