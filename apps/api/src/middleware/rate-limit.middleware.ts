/**
 * src/middleware/rate-limit.middleware.ts
 *
 * Small in-memory rate limiter for authentication routes. It avoids a new
 * dependency and is suitable for a single API process. A distributed deployment
 * should replace the Map with a shared store such as Redis.
 */

import { RequestHandler } from 'express';

import { sendError } from '../utils/apiResponse';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitOptions {
  windowMs: number;
  max: number;
  name: string;
}

const entries = new Map<string, RateLimitEntry>();

export function createRateLimit({ windowMs, max, name }: RateLimitOptions): RequestHandler {
  return (req, res, next) => {
    const now = Date.now();

    for (const [key, entry] of entries) {
      if (entry.resetAt <= now) {
        entries.delete(key);
      }
    }

    const clientKey = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    const key = `${name}:${clientKey}`;
    const existing = entries.get(key);
    const entry =
      existing && existing.resetAt > now ? existing : { count: 0, resetAt: now + windowMs };

    entry.count += 1;
    entries.set(key, entry);

    const remaining = Math.max(0, max - entry.count);
    const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > max) {
      res.setHeader('Retry-After', String(retryAfter));
      sendError(
        res,
        429,
        'Too many authentication attempts. Please try again shortly.',
        'RATE_LIMITED'
      );
      return;
    }

    next();
  };
}

/** Shared limiter for register, login, refresh, logout, and logout-all. */
export const authRateLimiter = createRateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  name: 'auth',
});
