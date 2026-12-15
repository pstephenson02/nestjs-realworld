import { badRequest, password, unauthorized, useApi } from './helpers/http';

const api = useApi();

it('updates user fields, preserves omitted or null fields, and ignores the password', async () => {
  const user = await api.register('before-update');
  const update = (fields: object) =>
    api.http
      .put('/api/user')
      .set('Authorization', user.auth)
      .send({ user: fields });
  const updated = {
    username: 'after-update',
    email: 'updated@example.test',
    bio: 'New bio',
    image: 'https://example.test/profile.png',
  };
  const expected = { user: { ...updated, token: expect.any(String) } };
  const first = await update({
    ...updated,
    password: 'ignored-password',
  }).expect(200);
  expect(first.body).toEqual(expected);
  const omitted = await update({}).expect(200);
  expect(omitted.body).toEqual(expected);
  const nullable = await update({
    username: null,
    email: null,
    bio: null,
    image: null,
  }).expect(200);
  expect(nullable.body).toEqual(expected);

  const current = await api.http
    .get('/api/user')
    .set('Authorization', user.auth)
    .expect(200);
  expect(current.body).toEqual(expected);
  const login = (candidate: string) =>
    api.http
      .post('/api/users/login')
      .send({ user: { email: updated.email, password: candidate } });
  expect((await login(password).expect(200)).body).toEqual(expected);
  await login('ignored-password').expect(401, unauthorized);
});

it('requires authentication for updates and rejects a duplicate email without changing the user', async () => {
  const user = await api.register('update-owner');
  const other = await api.register('update-other');
  const payload = { user: { email: other.email } };
  await api.http.put('/api/user').send(payload).expect(401, unauthorized);
  await api.http
    .put('/api/user')
    .set('Authorization', user.auth)
    .send(payload)
    .expect(400, badRequest('This email is already used'));
  const current = await api.http
    .get('/api/user')
    .set('Authorization', user.auth)
    .expect(200);
  expect(current.body.user.email).toBe(user.email);
});
