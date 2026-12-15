import { badRequest, isoDate, unauthorized, useApi } from './helpers/http';

const api = useApi();

it('returns comments newest first and lets the article author or comment author delete', async () => {
  const owner = await api.register('comment-article-owner');
  const writer = await api.register('comment-writer');
  const outsider = await api.register('comment-outsider');
  const { path } = await api.createArticle('Comments Subject', owner.auth);
  const another = await api.createArticle('Wrong Article', owner.auth);
  const comments = `${path}/comments`;
  await api.http.get(comments).expect(200, { comments: [] });
  const create = (body: string) =>
    api.http.post(comments).send({ comment: { body } });
  await create('unauthenticated comment').expect(401, unauthorized);
  const first = await create('First comment')
    .set('Authorization', writer.auth)
    .expect(200);
  const second = await create('').set('Authorization', writer.auth).expect(200);
  const firstId: number = first.body.comment.id;
  const secondId: number = second.body.comment.id;
  expect(secondId).toBeGreaterThan(firstId);
  const comment = (id: number, body: string) => ({
    id,
    body,
    author: {
      username: writer.username,
      bio: null,
      image: null,
      following: false,
    },
    createdAt: isoDate,
    updatedAt: isoDate,
  });
  expect(first.body).toEqual({ comment: comment(firstId, 'First comment') });
  expect(second.body).toEqual({ comment: comment(secondId, '') });

  const list = await api.http.get(comments).expect(200);
  expect(list.body).toEqual({
    comments: [second.body.comment, first.body.comment],
  });
  await api.http.delete(`${comments}/${firstId}`).expect(401, unauthorized);
  await api.http
    .delete(`${comments}/${firstId}`)
    .set('Authorization', outsider.auth)
    .expect(400, badRequest('You cannot delete comment of different user'));
  await api.http
    .delete(`${another.path}/comments/${firstId}`)
    .set('Authorization', owner.auth)
    .expect(400, badRequest('Comment not found'));
  await api.http
    .delete(`${comments}/1.5`)
    .set('Authorization', owner.auth)
    .expect(400, badRequest('Validation failed (numeric string is expected)'));
  await api.http.get(comments).expect(200, list.body);

  await api.http
    .delete(`${comments}/${firstId}`)
    .set('Authorization', writer.auth)
    .set('Content-Type', 'application/json')
    .expect(200, {});
  await api.http.get(comments).expect(200, { comments: [second.body.comment] });
  await api.http
    .delete(`${comments}/${secondId}`)
    .set('Authorization', owner.auth)
    .set('Content-Type', 'application/json')
    .expect(200, {});
  await api.http.get(comments).expect(200, { comments: [] });
});
