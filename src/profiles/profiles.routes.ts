import type { Router } from 'express';
import type { AuthMiddleware } from '../auth/auth.middleware';
import { requireSupportedMediaType } from '../http/request-body';
import type { ProfilesService } from './profiles.service';

export function registerProfilesRoutes(
  router: Router,
  profiles: ProfilesService,
  { requireAuth, optionalAuth }: AuthMiddleware,
) {
  router.get<{ username: string }>(
    '/profiles/:username',
    optionalAuth,
    async (req, res) => {
      res.json({
        profile: await profiles.get(
          req.params.username,
          res.locals.currentUser,
        ),
      });
    },
  );

  router.post<{ username: string }>(
    '/profiles/:username/follow',
    requireSupportedMediaType,
    requireAuth,
    async (req, res) => {
      res.json({
        profile: await profiles.follow(
          req.params.username,
          true,
          res.locals.currentUser!,
        ),
      });
    },
  );

  router.delete<{ username: string }>(
    '/profiles/:username/follow',
    requireSupportedMediaType,
    requireAuth,
    async (req, res) => {
      res.json({
        profile: await profiles.follow(
          req.params.username,
          false,
          res.locals.currentUser!,
        ),
      });
    },
  );
}
