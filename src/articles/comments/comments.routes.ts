import type { Router } from 'express';
import type { AuthMiddleware } from '../../auth/auth.middleware';
import { badRequest } from '../../http/errors';
import { requireSupportedMediaType } from '../../http/request-body';
import type { CommentsService } from './comments.service';
import type { NewCommentRequest } from './dto/comment-create.dto';

export function registerCommentsRoutes(
  router: Router,
  comments: CommentsService,
  { requireAuth, optionalAuth }: AuthMiddleware,
) {
  router.get<{ slug: string }>(
    '/articles/:slug/comments',
    optionalAuth,
    async (req, res) => {
      res.json({
        comments: await comments.list(req.params.slug, res.locals.currentUser),
      });
    },
  );

  router.post<{ slug: string }, unknown, NewCommentRequest>(
    '/articles/:slug/comments',
    requireSupportedMediaType,
    requireAuth,
    async (req, res) => {
      res.json({
        comment: await comments.create(
          req.params.slug,
          req.body.comment,
          res.locals.currentUser!,
        ),
      });
    },
  );

  router.delete<{ slug: string; commentId: string }>(
    '/articles/:slug/comments/:commentId',
    requireSupportedMediaType,
    requireAuth,
    async (req, res) => {
      const { slug, commentId } = req.params;
      const id = Number(commentId);
      if (!/^-?\d+$/.test(commentId) || !Number.isFinite(id)) {
        throw badRequest('Validation failed (numeric string is expected)');
      }
      await comments.delete(slug, id, res.locals.currentUser!);
      res.json({});
    },
  );
}
