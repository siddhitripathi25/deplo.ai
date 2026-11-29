/**
 * src/app.ts
 *
 * Express application factory.
 *
 * This file creates and configures the Express app — middleware, routes, and
 * error handlers. It does NOT start the HTTP server. The server is started in
 * server.ts, which keeps application configuration separate from process
 * lifecycle concerns (useful for testing).
 */

import cors, { CorsOptions } from 'cors';
import express, { Application } from 'express';

import { env } from './config/env';
import { errorMiddleware, notFoundMiddleware, securityHeadersMiddleware } from './middleware';
import { healthRouter, v1Router } from './routes';

const BODY_LIMIT = '1mb';

export function createApp(): Application {
  const app = express();

  app.disable('x-powered-by');

  // -------------------------------------------------------------------------
  // Core middleware
  // -------------------------------------------------------------------------
  app.use(securityHeadersMiddleware);

  app.use(express.json({ limit: BODY_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: BODY_LIMIT }));

  const corsOptions: CorsOptions = {
    origin: [...env.corsOrigin],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
  app.use(cors(corsOptions));

  // -------------------------------------------------------------------------
  // Routes
  // -------------------------------------------------------------------------

  // Canonical versioned API. New resources belong in v1Router.
  app.use('/api/v1', v1Router);

  // Legacy health endpoint used by the existing mobile application.
  app.use('/api', healthRouter);

  // -------------------------------------------------------------------------
  // Error handling — must be registered after all routes
  // -------------------------------------------------------------------------

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
