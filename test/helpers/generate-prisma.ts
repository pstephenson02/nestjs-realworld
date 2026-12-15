import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

export default function generatePrisma() {
  execFileSync(process.execPath, ['node_modules/.bin/prisma', 'generate'], {
    cwd: resolve(__dirname, '../..'),
    // Prisma config requires a URL even though generate never opens a database.
    env: { ...process.env, DATABASE_URL: 'file::memory:' },
    stdio: 'inherit',
  });
}
