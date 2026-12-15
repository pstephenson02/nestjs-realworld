import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';

export const jwtSecret = 'conduit-http-test-secret';

export async function startServer() {
  const directory = await mkdtemp(join(tmpdir(), 'conduit-http-'));
  const databasePath = join(directory, 'test.db');
  const previous = {
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
  };
  process.env.DATABASE_URL = `file:${databasePath}`;
  process.env.JWT_SECRET = jwtSecret;
  let app: INestApplication | undefined;

  async function close() {
    try {
      await app?.close();
    } finally {
      for (const [name, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
      await rm(directory, { recursive: true, force: true });
    }
  }

  const create = NestFactory.create.bind(NestFactory);
  let listening!: (url: string) => void;
  let startupFailed!: (error: unknown) => void;
  const address = new Promise<string>((resolve, reject) => {
    listening = resolve;
    startupFailed = reject;
  });
  // Use the real entrypoint so the test exercises its pipes, hooks and Swagger
  // setup. Only the fixed production binding is replaced.
  const factory = jest
    .spyOn(NestFactory, 'create')
    .mockImplementation(async (module, adapter, options) => {
      const instance: INestApplication = await create(module, adapter, {
        ...options,
        logger: false,
        abortOnError: false,
      });
      app = instance;
      return new Proxy(instance, {
        get(target, key) {
          if (key !== 'listen') return Reflect.get(target, key);
          return async () => {
            try {
              const server: unknown = await target.listen(0, '127.0.0.1');
              listening(await target.getUrl());
              return server;
            } catch (error) {
              startupFailed(error);
            }
          };
        },
      });
    });

  try {
    execFileSync(process.execPath, ['node_modules/.bin/prisma', 'db', 'push'], {
      cwd: resolve(__dirname, '../..'),
      env: process.env,
      stdio: 'pipe',
    });
    await import('../../src/main');
    return { baseUrl: await address, databasePath, close };
  } catch (error) {
    await close();
    throw error;
  } finally {
    factory.mockRestore();
  }
}
