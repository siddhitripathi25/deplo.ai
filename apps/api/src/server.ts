/**
 * src/server.ts
 *
 * Application entry point.
 *
 * Responsibilities:
 *  1. Load configuration (via src/config/env.ts).
 *  2. Initialize Prisma without crashing on temporary DB outages.
 *  3. Create the Express app.
 *  4. Start the HTTP server and register graceful shutdown handlers.
 */

import { createApp } from './app';
import { disconnectDatabase, initializeDatabase } from './config/database';
import { env } from './config/env';
import { logError, logInfo } from './utils/logger';

async function startServer(): Promise<void> {
  await initializeDatabase();

  const app = createApp();
  const server = app.listen(env.port, () => {
    logInfo('Server', 'deplo.ai API running');
    logInfo('Server', `Environment: ${env.nodeEnv}`);
    logInfo('Server', `Port: ${env.port}`);
    logInfo('Server', `Health: http://localhost:${env.port}/api/health`);
    logInfo('Server', `API v1 health: http://localhost:${env.port}/api/v1/health`);
  });

  const shutdown = (signal: string): void => {
    logInfo('Server', `${signal} received; shutting down`);
    server.close(async (closeError) => {
      await disconnectDatabase();
      if (closeError) {
        logError('Server', 'HTTP server close failed', closeError);
        process.exitCode = 1;
      }
      process.exit();
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

void startServer().catch((error) => {
  logError('Server', 'Failed to start', error);
  process.exit(1);
});
