import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { useApi } from './helpers/http';

const api = useApi();

it.each(['/api', '/api/'])(
  'serves the public Swagger UI at %s',
  async (path) => {
    const response = await api.http
      .get(path)
      .expect(200)
      .expect('Content-Type', /text\/html/);
    expect(response.text).toContain('Swagger UI');
    expect(response.text).toContain('swagger-ui.css');
  },
);

it('serves the complete OpenAPI JSON document', async () => {
  const response = await api.http
    .get('/api-json')
    .expect(200)
    .expect('Content-Type', /application\/json/);
  const snapshot = readFileSync(
    resolve(__dirname, '../openapi/conduit.openapi.json'),
    'utf8',
  );
  expect(response.body).toStrictEqual(JSON.parse(snapshot));
});

it('serves the OpenAPI document as YAML', async () => {
  const response = await api.http
    .get('/api-yaml')
    .expect(200)
    .expect('Content-Type', /yaml/);
  expect(response.text).toMatch(/^openapi: 3\.0\.0$/m);
  expect(response.text).toMatch(/^\s+title: Conduit API$/m);
  expect(response.text).toMatch(/^\s+version: (['"])?1\.0\.0\1$/m);
  expect(response.text).toMatch(/^ {2}\/articles\/feed:$/m);
});
