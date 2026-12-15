import type { Request, Router } from 'express';
import type { AuthMiddleware } from '../auth/auth.middleware';
import { requireSupportedMediaType } from '../http/request-body';
import type { PagedQuery } from '../pagination';
import type { ArticlesService } from './articles.service';
import type { NewArticleRequest } from './dto/article-create.dto';
import type { UpdateArticleRequest } from './dto/article-update.dto';

function queryValue(query: Request['query'], key: string) {
  const value = query[key];
  if (value === undefined || typeof value === 'string') return value;
  throw new Error(`Expected a single ${key} query value`);
}

function pagination(query: Request['query']): PagedQuery {
  return {
    limit: Number(queryValue(query, 'limit') ?? 20),
    offset: Number(queryValue(query, 'offset') ?? 0),
  };
}

export function registerArticlesRoutes(
  router: Router,
  articles: ArticlesService,
  { requireAuth, optionalAuth }: AuthMiddleware,
) {
  router.get('/articles', optionalAuth, async (req, res) => {
    const [items, count] = await articles.list(
      {
        ...pagination(req.query),
        author: queryValue(req.query, 'author'),
        tag: queryValue(req.query, 'tag'),
        favorited: queryValue(req.query, 'favorited'),
      },
      res.locals.currentUser,
    );
    res.json({ articles: items, articlesCount: count });
  });

  router.get('/articles/feed', requireAuth, async (req, res) => {
    const [items, count] = await articles.feed(
      pagination(req.query),
      res.locals.currentUser!,
    );
    res.json({ articles: items, articlesCount: count });
  });

  router.get<{ slug: string }>(
    '/articles/:slug',
    optionalAuth,
    async (req, res) => {
      res.json({
        article: await articles.get(req.params.slug, res.locals.currentUser),
      });
    },
  );

  router.post<never, unknown, NewArticleRequest>(
    '/articles',
    requireSupportedMediaType,
    requireAuth,
    async (req, res) => {
      res.json({
        article: await articles.create(
          req.body.article,
          res.locals.currentUser!,
        ),
      });
    },
  );

  router.put<{ slug: string }, unknown, UpdateArticleRequest>(
    '/articles/:slug',
    requireSupportedMediaType,
    requireAuth,
    async (req, res) => {
      res.json({
        article: await articles.update(
          req.params.slug,
          req.body.article,
          res.locals.currentUser!,
        ),
      });
    },
  );

  router.delete<{ slug: string }>(
    '/articles/:slug',
    requireSupportedMediaType,
    requireAuth,
    async (req, res) => {
      await articles.delete(req.params.slug, res.locals.currentUser!);
      res.json({});
    },
  );

  router.post<{ slug: string }>(
    '/articles/:slug/favorite',
    requireSupportedMediaType,
    requireAuth,
    async (req, res) => {
      res.json({
        article: await articles.favorite(
          req.params.slug,
          true,
          res.locals.currentUser!,
        ),
      });
    },
  );

  router.delete<{ slug: string }>(
    '/articles/:slug/favorite',
    requireSupportedMediaType,
    requireAuth,
    async (req, res) => {
      res.json({
        article: await articles.favorite(
          req.params.slug,
          false,
          res.locals.currentUser!,
        ),
      });
    },
  );
}
