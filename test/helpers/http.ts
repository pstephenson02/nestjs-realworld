import * as request from 'supertest';
import { startServer } from './server';

export const password = 'sample-password';
export const authorization = (token: string) => `Token ${token}`;
export const isoDate = expect.stringMatching(
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
);
export const unauthorized = { statusCode: 401, message: 'Unauthorized' };

export function badRequest(message: string) {
  return { statusCode: 400, error: 'Bad Request', message };
}

export function useApi() {
  let server: Awaited<ReturnType<typeof startServer>>;
  beforeAll(async () => {
    server = await startServer();
  });
  afterAll(async () => {
    await server?.close();
  });

  return {
    get http() {
      return request(server.baseUrl);
    },
    get databasePath() {
      return server.databasePath;
    },
    async register(username: string) {
      const email = `${username}@example.test`;
      const response = await this.http
        .post('/api/users')
        .send({ user: { username, email, password } })
        .expect(200);
      const token: string = response.body.user.token;
      return { username, email, token, auth: authorization(token) };
    },
    async createArticle(title: string, auth: string, tagList: string[] = []) {
      const response = await this.http
        .post('/api/articles')
        .set('Authorization', auth)
        .send({
          article: { title, description: 'Summary', body: 'Text', tagList },
        })
        .expect(200);
      const slug: string = response.body.article.slug;
      return { slug, path: `/api/articles/${slug}`, response };
    },
  };
}
