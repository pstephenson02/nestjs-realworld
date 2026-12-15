import type { Router } from 'express';
import type { AuthService } from '../auth/auth.service';
import { unauthorized } from '../http/errors';
import type { LoginUserRequest } from './dto/login.dto';
import type { NewUserRequest } from './dto/register.dto';
import type { UsersService } from './users.service';

export function registerUsersRoutes(
  router: Router,
  users: UsersService,
  auth: AuthService,
) {
  router.post<never, unknown, NewUserRequest>('/users', async (req, res) => {
    const user = await users.register(req.body.user);
    res.json({ user: auth.getUserWithToken(user) });
  });

  router.post<never, unknown, LoginUserRequest>(
    '/users/login',
    async (req, res) => {
      const credentials = req.body?.user;
      if (!credentials?.email || !credentials.password) throw unauthorized();
      const user = await auth.validateUser(
        credentials.email,
        credentials.password,
      );
      if (!user) throw unauthorized();
      res.json({ user: auth.getUserWithToken(user) });
    },
  );
}
