import { deleteUserFixture, expiredToken } from './helpers/fixtures';
import {
  authorization,
  badRequest,
  password,
  unauthorized,
  useApi,
} from './helpers/http';

const api = useApi();

it('registers and logs in by email, returning only the public user fields', async () => {
  const user = {
    email: 'reader@example.test',
    username: 'reader',
    password,
  };
  const publicUser = {
    email: user.email,
    username: user.username,
    bio: '',
    image: '',
    token: expect.any(String),
  };

  const response = await api.http.post('/api/users').send({ user }).expect(200);
  expect(response.body).toEqual({ user: publicUser });
  const [, payload] = (response.body.user.token as string).split('.');
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
  expect(claims).toEqual({
    sub: expect.any(Number),
    username: user.username,
    iat: expect.any(Number),
    exp: expect.any(Number),
  });
  expect(claims.exp - claims.iat).toBe(7 * 24 * 60 * 60);

  const login = await api.http
    .post('/api/users/login')
    .send({ user: { email: user.email, password } })
    .expect(200);
  expect(login.body).toEqual({ user: publicUser });

  await api.http
    .post('/api/users')
    .send({ user: { ...user, username: 'another-reader' } })
    .expect(400, badRequest('This email is already used'));
});

it('rejects a wrong password, username in place of email, and missing credentials', async () => {
  const user = await api.register('local-login');
  for (const credentials of [
    { email: user.email, password: 'incorrect-password' },
    { email: user.username, password },
    { email: 'unregistered@example.test', password },
    { email: user.email },
    { password },
    {},
  ]) {
    await api.http
      .post('/api/users/login')
      .send({ user: credentials })
      .expect(401, unauthorized);
  }
});

it('accepts case-insensitive Token auth and rejects missing, Bearer, invalid and expired tokens', async () => {
  const user = await api.register('token-scheme');
  const success = await api.http
    .get('/api/user')
    .set('Authorization', `tOkEn ${user.token}`)
    .expect(200);
  expect(success.body).toEqual({
    user: {
      username: user.username,
      email: user.email,
      bio: '',
      image: '',
      token: expect.any(String),
    },
  });
  await api.http.get('/api/user').expect(401, unauthorized);
  for (const auth of [
    `Bearer ${user.token}`,
    authorization('not-a-jwt'),
    authorization(expiredToken(user.token)),
  ]) {
    await api.http
      .get('/api/user')
      .set('Authorization', auth)
      .expect(401, unauthorized);
  }
});

it('rejects a previously valid token after its user is deleted', async () => {
  const user = await api.register('deleted-token-user');
  const currentUser = () =>
    api.http.get('/api/user').set('Authorization', user.auth);
  await currentUser().expect(200);
  deleteUserFixture(api.databasePath, user.email);
  await currentUser().expect(401, unauthorized);
});
