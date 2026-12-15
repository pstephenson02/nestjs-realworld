import { expiredToken } from './helpers/fixtures';
import {
  authorization,
  badRequest,
  unauthorized,
  useApi,
} from './helpers/http';

const api = useApi();

it('shows guest profiles and follows or unfollows idempotently with empty JSON action bodies', async () => {
  const reader = await api.register('following-reader');
  const author = await api.register('followed-author');
  const path = `/api/profiles/${author.username}`;
  const guest = {
    profile: {
      username: author.username,
      bio: null,
      image: null,
      following: false,
    },
  };
  const followed = { profile: { ...guest.profile, following: true } };
  await api.http.get(path).expect(200, guest);
  await api.http.get(path).set('Authorization', reader.auth).expect(200, guest);
  for (let attempt = 0; attempt < 2; attempt++) {
    await api.http
      .post(`${path}/follow`)
      .set('Authorization', reader.auth)
      .set('Content-Type', 'application/json')
      .set('Content-Length', '0')
      .expect(200, followed);
  }
  await api.http
    .get(path)
    .set('Authorization', reader.auth)
    .expect(200, followed);
  for (const auth of [
    `Bearer ${reader.token}`,
    authorization('invalid'),
    authorization(expiredToken(reader.token)),
  ]) {
    await api.http.get(path).set('Authorization', auth).expect(200, guest);
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    await api.http
      .delete(`${path}/follow`)
      .set('Authorization', reader.auth)
      .set('Content-Type', 'application/json')
      .expect(200, guest);
  }
  await api.http.get(path).set('Authorization', reader.auth).expect(200, guest);
});

it('rejects unauthenticated actions and self-follow/unfollow', async () => {
  const user = await api.register('self-follower');
  const path = `/api/profiles/${user.username}/follow`;
  for (const method of ['post', 'delete'] as const) {
    await api.http[method](path).expect(401, unauthorized);
    await api.http[method](path)
      .set('Authorization', user.auth)
      .expect(400, badRequest('Cannot follow yourself'));
  }
});
