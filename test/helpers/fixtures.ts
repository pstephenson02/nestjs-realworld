import { createHmac } from 'node:crypto';
import * as Database from 'better-sqlite3';
import { jwtSecret } from './server';

export function expiredToken(token: string) {
  const [header, payload] = token.split('.');
  const claims: { iat: number; exp: number } = JSON.parse(
    Buffer.from(payload, 'base64url').toString(),
  );
  const exp = claims.iat - 1;
  const expiredClaims = Buffer.from(
    JSON.stringify({ ...claims, iat: exp - 3600, exp }),
  ).toString('base64url');
  const unsigned = `${header}.${expiredClaims}`;
  const signature = createHmac('sha256', jwtSecret)
    .update(unsigned)
    .digest('base64url');
  return `${unsigned}.${signature}`;
}

export function deleteUserFixture(databasePath: string, email: string) {
  // The API has no user-deletion route. Modify only the isolated fixture DB.
  const db = new Database(databasePath, { fileMustExist: true });
  try {
    expect(
      db.prepare('DELETE FROM User WHERE email = ?').run(email).changes,
    ).toBe(1);
  } finally {
    db.close();
  }
}
