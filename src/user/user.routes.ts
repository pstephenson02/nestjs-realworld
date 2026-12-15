import type { Router } from 'express';
import type { AuthMiddleware } from '../auth/auth.middleware';
import type { AuthService } from '../auth/auth.service';
import { requireSupportedMediaType } from '../http/request-body';
import type { UpdateUserRequest } from './dto/update-user.dto';
import type { UserService } from './user.service';

export function registerUserRoutes(
  router: Router,
  users: UserService,
  auth: AuthService,
  { requireAuth }: AuthMiddleware,
) {
  router.get('/user', requireAuth, (_req, res) => {
    res.json({ user: auth.getUserWithToken(res.locals.currentUser!) });
  });

  router.put<never, unknown, UpdateUserRequest>(
    '/user',
    requireSupportedMediaType,
    requireAuth,
    async (req, res) => {
      const user = await users.update(req.body.user, res.locals.currentUser!);
      res.json({ user: auth.getUserWithToken(user) });
    },
  );
}
