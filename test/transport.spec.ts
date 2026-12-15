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

it('returns the unknown route error envelope', async () => {
  await api.http.get('/api/no-such-route').expect(404, {
    statusCode: 404,
    error: 'Not Found',
    message: 'Cannot GET /api/no-such-route',
  });
});

it('returns the unknown route envelope even with an unsupported request body', async () => {
  await api.http
    .post('/api/no-such-route')
    .set('Content-Type', 'application/vnd.api+json')
    .send('{"user":{}}')
    .expect(404, {
      statusCode: 404,
      error: 'Not Found',
      message: 'Cannot POST /api/no-such-route',
    });
});

it.each(['/api/users', '/api/no-such-route'])(
  'returns the exact malformed JSON error envelope for %s',
  async (path) => {
    await api.http
      .post(path)
      .set('Content-Type', 'application/json')
      .send('{"user":')
      .expect('Content-Type', /application\/json/)
      .expect(400, {
        statusCode: 400,
        message:
          "Body is not valid JSON but content-type is set to 'application/json'",
      });
  },
);

it('rejects empty JSON with a charset before executing a favorite action', async () => {
  const user = await api.register('empty-json-favorite');
  const article = await api.createArticle('Empty JSON Favorite', user.auth);
  await api.http
    .post(`${article.path}/favorite`)
    .set('Authorization', user.auth)
    .set('Content-Type', 'application/json; charset=utf-8')
    .set('Content-Length', '0')
    .expect('Content-Type', /application\/json/)
    .expect(400, {
      statusCode: 400,
      message:
        "Body cannot be empty when content-type is set to 'application/json'",
    });
  const response = await api.http.get(article.path).expect(200);
  expect(response.body.article.favoritesCount).toBe(0);
});

it('rejects unsupported media types before handling the body', async () => {
  await api.http
    .post('/api/users')
    .set('Content-Type', 'application/vnd.api+json')
    .send('{"user":{}}')
    .expect('Content-Type', /application\/json/)
    .expect(415, { statusCode: 415, message: 'Unsupported Media Type' });
});

it('rejects OPTIONS preflights missing either required header', async () => {
  for (const headers of [
    {},
    { Origin: 'https://frontend.example.test' },
    { 'Access-Control-Request-Method': 'GET' },
  ]) {
    await api.http
      .options('/api/tags')
      .set(headers as Record<string, string>)
      .expect('Access-Control-Allow-Origin', '*')
      .expect('Content-Type', /text\/plain/)
      .expect(400, 'Invalid Preflight Request');
  }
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
