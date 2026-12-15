import type { RequestHandler } from 'express';
import type { User } from '../generated/prisma/client';
import { unauthorized } from '../http/errors';
import type { AuthService } from './auth.service';

declare module 'express-serve-static-core' {
  interface Locals {
    currentUser?: User;
  }
}

export function createAuthMiddleware(auth: AuthService) {
  const requireAuth: RequestHandler = async (req, res, next) => {
    const user = await auth.userFromAuthorization(req.get('Authorization'));
    if (!user) throw unauthorized();
    res.locals.currentUser = user;
    next();
  };

  const optionalAuth: RequestHandler = async (req, res, next) => {
    try {
      const user = await auth.userFromAuthorization(req.get('Authorization'));
      if (user) res.locals.currentUser = user;
    } catch {
      // Guest routes continue even when the auth strategy fails.
    }
    next();
  };

  return { requireAuth, optionalAuth };
}

export type AuthMiddleware = ReturnType<typeof createAuthMiddleware>;
