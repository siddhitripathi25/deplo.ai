import type { AuthenticatedUser } from './api';

declare global {
  namespace Express {
    interface Request {
      /** Set only by `authenticate` after a valid access token has been verified. */
      authUser?: AuthenticatedUser;
    }
  }
}

export {};
