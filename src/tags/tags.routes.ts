import type { Router } from 'express';
import type { TagsService } from './tags.service';

export function registerTagsRoutes(router: Router, tags: TagsService) {
  router.get('/tags', async (_req, res) => {
    res.json({ tags: await tags.list() });
  });
}
