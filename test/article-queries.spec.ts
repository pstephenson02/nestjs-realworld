import { unauthorized, useApi } from './helpers/http';

const api = useApi();

it('lists newest IDs first and applies defaults, limit, offset and count before pagination', async () => {
  const author = await api.register('paged-author');
  const slugs = Array.from(
    { length: 22 },
    (_, index) => `page-item-${index + 1}`,
  );
  for (const slug of slugs) {
    await api.createArticle(slug, author.auth);
  }
  const newestFirst = slugs.reverse();
  for (const [query, expected] of [
    [{}, newestFirst.slice(0, 20)],
    [{ limit: 100 }, newestFirst.slice(0, 20)],
    [{ limit: 3, offset: 2 }, newestFirst.slice(2, 5)],
    [{ limit: 3, offset: 21 }, newestFirst.slice(21)],
    [{ limit: 0 }, []],
  ] as const) {
    const result = await api.http
      .get('/api/articles')
      .query({ author: author.username, ...query })
      .expect(200);
    expect(result.body.articlesCount).toBe(22);
    expect(
      result.body.articles.map((article: { slug: string }) => article.slug),
    ).toEqual(expected);
  }
});

it('filters by author substring and exact tag and favoriting username, including combined filters', async () => {
  const author = await api.register('writer-unique');
  const other = await api.register('outside-writer');
  const reader = await api.register('distinct-bookmarker');
  const one = await api.createArticle('Filter One', author.auth, ['node']);
  const two = await api.createArticle('Filter Two', author.auth, ['nodejs']);
  const three = await api.createArticle('Filter Three', other.auth, ['node']);
  await api.http
    .post(`${one.path}/favorite`)
    .set('Authorization', reader.auth)
    .expect(200);
  await api.http
    .post(`${three.path}/favorite`)
    .set('Authorization', reader.auth)
    .expect(200);

  for (const [query, slugs, total] of [
    [{ author: 'unique' }, [two.slug, one.slug], 2],
    [{ tag: 'node' }, [three.slug, one.slug], 2],
    [{ tag: 'nod' }, [], 0],
    [{ favorited: reader.username }, [three.slug, one.slug], 2],
    [{ favorited: 'bookmarker' }, [], 0],
    [
      { author: 'writer', tag: 'node', favorited: reader.username, limit: 1 },
      [three.slug],
      2,
    ],
    [
      { author: 'unique', tag: 'node', favorited: reader.username },
      [one.slug],
      1,
    ],
  ] as const) {
    const result = await api.http.get('/api/articles').query(query).expect(200);
    expect(result.body.articlesCount).toBe(total);
    expect(
      result.body.articles.map((article: { slug: string }) => article.slug),
    ).toEqual(slugs);
  }
  const viewer = await api.http
    .get('/api/articles')
    .query({ favorited: reader.username })
    .set('Authorization', reader.auth)
    .expect(200);
  expect(
    viewer.body.articles.map(
      (article: { favorited: boolean }) => article.favorited,
    ),
  ).toEqual([true, true]);
});

it('restricts the authenticated feed to followed authors and paginates the matching rows', async () => {
  const reader = await api.register('feed-reader');
  const author = await api.register('feed-author');
  const other = await api.register('feed-other');
  const one = await api.createArticle('Feed One', author.auth);
  await api.createArticle('Feed Outside', other.auth);
  await api.createArticle('Feed Own', reader.auth);
  const two = await api.createArticle('Feed Two', author.auth);
  const feed = () =>
    api.http.get('/api/articles/feed').set('Authorization', reader.auth);
  await api.http.get('/api/articles/feed').expect(401, unauthorized);
  await feed().expect(200, { articles: [], articlesCount: 0 });
  const follow = `/api/profiles/${author.username}/follow`;
  await api.http.post(follow).set('Authorization', reader.auth).expect(200);
  const list = await feed().expect(200);
  expect(list.body).toEqual({
    articles: [two, one].map(({ slug }) =>
      expect.objectContaining({
        slug,
        author: {
          username: author.username,
          bio: null,
          image: null,
          following: true,
        },
      }),
    ),
    articlesCount: 2,
  });
  const page = await feed().query({ limit: 1, offset: 1 }).expect(200);
  expect(page.body).toEqual({
    articles: [list.body.articles[1]],
    articlesCount: 2,
  });
  await api.http.delete(follow).set('Authorization', reader.auth).expect(200);
  await feed().expect(200, { articles: [], articlesCount: 0 });
});
