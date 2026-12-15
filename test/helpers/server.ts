import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createApp } from '../../src/app';
import { PrismaService } from '../../src/prisma/prisma.service';

export const jwtSecret = 'conduit-http-test-secret';

export async function createTestDatabase() {
  const directory = await mkdtemp(join(tmpdir(), 'conduit-http-'));
  const databasePath = join(directory, 'test.db');
  const databaseUrl = `file:${databasePath}`;
  const close = () => rm(directory, { recursive: true, force: true });
  try {
    execFileSync(process.execPath, ['node_modules/.bin/prisma', 'db', 'push'], {
      cwd: resolve(__dirname, '../..'),
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'pipe',
    });
    return { databasePath, databaseUrl, close };
  } catch (error) {
    await close();
    throw error;
  }
}

export async function startServer() {
  const database = await createTestDatabase();
  const prisma = new PrismaService(database.databaseUrl);
  try {
    await prisma.$connect();
    const server = createServer(createApp(prisma, jwtSecret));
    await once(server.listen(0, '127.0.0.1'), 'listening');
    const { port } = server.address() as AddressInfo;

    return {
      baseUrl: `http://127.0.0.1:${port}`,
      databasePath: database.databasePath,
      async close() {
        try {
          await new Promise<void>((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
          });
        } finally {
          try {
            await prisma.$disconnect();
          } finally {
            await database.close();
          }
        }
      },
    };
  } catch (error) {
    try {
      await prisma.$disconnect();
    } finally {
      await database.close();
    }
    throw error;
  }
}
