import { badRequest, isoDate, unauthorized, useApi } from './helpers/http';

const api = useApi();

it('creates, reads, updates, and deletes articles with stable slugs and author-only writes', async () => {
  const owner = await api.register('article-owner');
  const other = await api.register('article-other');
  const { path, response } = await api.createArticle(
    'MiXeD Case Title',
    owner.auth,
    ['zebra', 'alpha', 'zebra'],
  );
  const article = {
    slug: 'mixed-case-title',
    title: 'MiXeD Case Title',
    description: 'Summary',
    body: 'Text',
    createdAt: isoDate,
    updatedAt: isoDate,
    tagList: ['alpha', 'zebra'],
    author: {
      username: owner.username,
      bio: null,
      image: null,
      following: false,
    },
    favorited: false,
    favoritesCount: 0,
  };
  expect(response.body).toEqual({ article });
  expect((await api.http.get(path).expect(200)).body).toEqual({ article });

  const payload = {
    article: { title: 'Renamed Title', description: '', tagList: ['ignored'] },
  };
  const create = () =>
    api.http.post('/api/articles').send({
      article: {
        title: 'MIXED CASE TITLE',
        description: 'Other',
        body: 'Other',
        tagList: [],
      },
    });
  await create().expect(401, unauthorized);
  await create()
    .set('Authorization', owner.auth)
    .expect(400, badRequest('Article with same title already exist'));
  await api.http.put(path).send(payload).expect(401, unauthorized);
  await api.http.delete(path).expect(401, unauthorized);
  const forbidden = badRequest('You cannot edit article from other authors');
  await api.http
    .put(path)
    .set('Authorization', other.auth)
    .send(payload)
    .expect(400, forbidden);
  await api.http
    .delete(path)
    .set('Authorization', other.auth)
    .expect(400, forbidden);
  expect((await api.http.get(path).expect(200)).body).toEqual({ article });

  const updated = await api.http
    .put(path)
    .set('Authorization', owner.auth)
    .send(payload)
    .expect(200);
  expect(updated.body).toEqual({
    article: { ...article, title: 'Renamed Title', description: '' },
  });
  await api.http.get('/api/articles/renamed-title').expect(404);
  await api.http
    .delete(path)
    .set('Authorization', owner.auth)
    .set('Content-Type', 'application/json')
    .expect(200, {});
  await api.http.get(path).expect(404);
});

it('favorites and unfavorites idempotently and reports guest and viewer flags separately', async () => {
  const author = await api.register('favorite-author');
  const reader = await api.register('favorite-reader');
  const { path } = await api.createArticle('Favorite Subject', author.auth);
  const actionPath = `${path}/favorite`;
  await api.http.post(actionPath).expect(401, unauthorized);
  await api.http.delete(actionPath).expect(401, unauthorized);
  const checkAction = async (method: 'post' | 'delete', favorited: boolean) => {
    const result = await api.http[method](actionPath)
      .set('Authorization', reader.auth)
      .set('Content-Type', 'application/json')
      .set('Content-Length', '0')
      .expect(200);
    expect(result.body.article).toMatchObject({
      favorited,
      favoritesCount: Number(favorited),
    });
  };
  await checkAction('post', true);
  await checkAction('post', true);
  for (const auth of [undefined, author.auth, 'Token invalid']) {
    const get = api.http.get(path);
    if (auth) get.set('Authorization', auth);
    expect((await get.expect(200)).body.article).toMatchObject({
      favorited: false,
      favoritesCount: 1,
    });
  }
  expect(
    (await api.http.get(path).set('Authorization', reader.auth).expect(200))
      .body.article,
  ).toMatchObject({ favorited: true, favoritesCount: 1 });
  await checkAction('delete', false);
  await checkAction('delete', false);
  expect((await api.http.get(path).expect(200)).body.article).toMatchObject({
    favorited: false,
    favoritesCount: 0,
  });
});
