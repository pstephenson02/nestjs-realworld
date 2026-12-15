import { useApi } from './helpers/http';

const api = useApi();

it('maps missing records from Prisma to HTTP 404', async () => {
  const user = await api.register('missing-record-reader');
  const article = await api.createArticle('Existing Article', user.auth);
  for (const call of [
    api.http.get('/api/profiles/no-such-profile'),
    api.http.get('/api/articles/no-such-article'),
    api.http.get('/api/articles/no-such-article/comments'),
    api.http
      .delete(`${article.path}/comments/9999`)
      .set('Authorization', user.auth),
  ]) {
    const response = await call
      .expect(404)
      .expect('Content-Type', /application\/json/);
    expect(response.body).toEqual({
      statusCode: 404,
      message: expect.stringMatching(/No record was found/i),
    });
  }
});

it('returns the unknown route and malformed JSON error envelopes', async () => {
  await api.http.get('/api/no-such-route').expect(404, {
    statusCode: 404,
    error: 'Not Found',
    message: 'Cannot GET /api/no-such-route',
  });
  const response = await api.http
    .post('/api/users')
    .set('Content-Type', 'application/json')
    .send('{"user":')
    .expect(400)
    .expect('Content-Type', /application\/json/);
  expect(response.body).toMatchObject({
    statusCode: 400,
    message: expect.stringMatching(/JSON/i),
  });
  expect(response.body).not.toHaveProperty('errors');
});

it('uses a generic 500 envelope for an unexpected query error', async () => {
  await api.http
    .get('/api/articles')
    .query({ limit: 'nonnumeric' })
    .expect(500, {
      statusCode: 500,
      message: 'Internal server error',
    });
});
