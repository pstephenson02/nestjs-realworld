import { PrismaClient } from '../generated/prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

export class PrismaService extends PrismaClient {
  constructor(url = process.env.DATABASE_URL || 'file:./dev.db') {
    super({ adapter: new PrismaBetterSqlite3({ url }) });
  }
}
