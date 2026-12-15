import { useApi } from './helpers/http';

const api = useApi();

it('lists unique sorted tags and retains them after the article is deleted', async () => {
  await api.http.get('/api/tags').expect(200, { tags: [] });
  const author = await api.register('tagged-author');
  const article = await api.createArticle('Tagged Article', author.auth, [
    'zebra',
    'alpha',
    'alpha',
  ]);
  await api.createArticle('Other Tagged Article', author.auth, [
    'zebra',
    'beta',
  ]);
  const tags = { tags: ['alpha', 'beta', 'zebra'] };
  await api.http.get('/api/tags').expect(200, tags);
  await api.http
    .delete(article.path)
    .set('Authorization', author.auth)
    .expect(200, {});
  await api.http.get('/api/tags').expect(200, tags);
});
