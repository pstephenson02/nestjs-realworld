import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as cors from 'cors';
import * as express from 'express';
import { dump } from 'js-yaml';
import * as swaggerUi from 'swagger-ui-express';
import { registerArticlesRoutes } from './articles/articles.routes';
import { ArticlesService } from './articles/articles.service';
import { registerCommentsRoutes } from './articles/comments/comments.routes';
import { CommentsService } from './articles/comments/comments.service';
import { createAuthMiddleware } from './auth/auth.middleware';
import { AuthService } from './auth/auth.service';
import { badRequest, handleError, notFound } from './http/errors';
import type { PrismaService } from './prisma/prisma.service';
import { registerProfilesRoutes } from './profiles/profiles.routes';
import { ProfilesService } from './profiles/profiles.service';
import { registerTagsRoutes } from './tags/tags.routes';
import { TagsService } from './tags/tags.service';
import { registerUserRoutes } from './user/user.routes';
import { UserService } from './user/user.service';
import { registerUsersRoutes } from './users/users.routes';
import { UsersService } from './users/users.service';

const handleEmptyJson: express.RequestHandler = (req, _res, next) => {
  const {
    'content-length': length,
    'content-type': contentType,
    'transfer-encoding': encoding,
  } = req.headers;
  if (!encoding && (!length || length === '0')) {
    if (contentType === 'application/json') delete req.headers['content-type'];
    else if (length === '0' && req.is('application/json')) {
      next(
        badRequest(
          'Body cannot be empty when content-type is set to application/json',
        ),
      );
      return;
    }
  }
  next();
};

function registerSwagger(app: express.Express) {
  const json = readFileSync(
    resolve(__dirname, '../openapi/conduit.openapi.json'),
    'utf8',
  );
  const spec = JSON.parse(json) as object;
  const yaml = dump(spec);
  const options = { swaggerOptions: { validatorUrl: null } };
  // Swagger's relative asset URLs must also resolve when opened at /api.
  const html = swaggerUi
    .generateHTML(spec, options)
    .replace('<head>', '<head><base href="/api/">');

  app.get(['/api', '/api/'], (_req, res) => {
    res.type('html').send(html);
  });
  app.get('/api-json', (_req, res) => {
    res.type('json').send(json);
  });
  app.get('/api-yaml', (_req, res) => {
    res.type('application/yaml').send(yaml);
  });
  app.use('/api', ...swaggerUi.serveFiles(spec, options));
}

export function createApp(prisma: PrismaService, jwtSecret?: string) {
  const app = express();
  app.disable('x-powered-by');
  app.enable('case sensitive routing');
  app.enable('strict routing');
  app.set('query parser', 'simple');
  app.use(cors());
  app.use(handleEmptyJson);
  app.use(express.json({ strict: false, limit: '1mb' }));

  registerSwagger(app);

  const api = express.Router({ caseSensitive: true, strict: true });
  const auth = new AuthService(prisma, jwtSecret);
  const middleware = createAuthMiddleware(auth);
  registerUsersRoutes(api, new UsersService(prisma), auth);
  registerUserRoutes(api, new UserService(prisma), auth, middleware);
  registerProfilesRoutes(api, new ProfilesService(prisma), middleware);
  registerArticlesRoutes(api, new ArticlesService(prisma), middleware);
  registerCommentsRoutes(api, new CommentsService(prisma), middleware);
  registerTagsRoutes(api, new TagsService(prisma));
  app.use('/api', api);

  app.use(notFound);
  app.use(handleError);
  return app;
}
