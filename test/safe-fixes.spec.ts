import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import * as request from 'supertest';
import { useApi } from './helpers/http';
import { createTestDatabase, jwtSecret } from './helpers/server';

describe('approved Express behavior changes', () => {
  const api = useApi();

  it('creates and persists an article with an empty tag list when tags are omitted', async () => {
    const author = await api.register('author-without-tags');
    const article = {
      title: 'No Tags',
      description: 'Summary',
      body: 'Text',
    };
    const response = await api.http
      .post('/api/articles')
      .set('Authorization', author.auth)
      .send({ article })
      .expect(200);
    expect(response.body.article).toMatchObject({
      ...article,
      slug: 'no-tags',
      tagList: [],
    });
    await api.http.get('/api/articles/no-tags').expect(200, response.body);
  });

  it.each(['PUT', 'DELETE'])(
    'advertises %s in cross-origin preflights',
    async (method) => {
      const response = await api.http
        .options('/api/articles/some-article')
        .set('Origin', 'https://frontend.example.test')
        .set('Access-Control-Request-Method', method)
        .expect('Access-Control-Allow-Origin', '*')
        .expect(204);
      expect(
        response.get('Access-Control-Allow-Methods')?.split(/\s*,\s*/),
      ).toEqual(
        expect.arrayContaining([
          'GET',
          'HEAD',
          'PUT',
          'PATCH',
          'POST',
          'DELETE',
        ]),
      );
    },
  );
});

it('builds and serves requests through npm run start:prod', async () => {
  const database = await createTestDatabase();
  const cwd = resolve(__dirname, '..');
  try {
    execFileSync('npm', ['run', 'build'], {
      cwd,
      stdio: 'pipe',
      timeout: 15_000,
    });
    const reservation = createServer();
    await once(reservation.listen(0, '0.0.0.0'), 'listening');
    const { port } = reservation.address() as AddressInfo;
    await new Promise<void>((resolve, reject) => {
      reservation.close((error) => (error ? reject(error) : resolve()));
    });

    const child = spawn('npm', ['run', 'start:prod'], {
      cwd,
      env: {
        ...process.env,
        PORT: String(port),
        DATABASE_URL: database.databaseUrl,
        JWT_SECRET: jwtSecret,
      },
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const closed = once(child, 'close');
    try {
      await new Promise<void>((resolve, reject) => {
        let output = '';
        const timer = setTimeout(
          () => reject(new Error(`Server did not start:\n${output}`)),
          8_000,
        );
        child.stdout.on('data', (chunk: Buffer) => {
          output += chunk.toString();
          if (
            output.includes(`Conduit API listening on http://0.0.0.0:${port}`)
          ) {
            clearTimeout(timer);
            resolve();
          }
        });
        child.stderr.on('data', (chunk: Buffer) => {
          output += chunk.toString();
        });
        void closed.then(
          () => {
            clearTimeout(timer);
            reject(
              new Error(
                `Production command exited before listening:\n${output}`,
              ),
            );
          },
          (error: unknown) => {
            clearTimeout(timer);
            reject(error);
          },
        );
      });
      await request(`http://127.0.0.1:${port}`)
        .get('/api/tags')
        .expect(200, { tags: [] });
    } finally {
      if (child.pid && child.exitCode === null && child.signalCode === null) {
        // npm starts a child shell and Node; stop this test's whole process group.
        process.kill(-child.pid, 'SIGTERM');
      }
      await closed;
    }
  } finally {
    await database.close();
  }
});
