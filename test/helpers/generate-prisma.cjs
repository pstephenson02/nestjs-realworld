const { execFileSync } = require('node:child_process');
const { resolve } = require('node:path');

execFileSync(process.execPath, ['node_modules/.bin/prisma', 'generate'], {
  cwd: resolve(__dirname, '../..'),
  // Prisma config requires a URL even though generate never opens a database.
  env: {
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL || 'file::memory:',
  },
  stdio: 'inherit',
});
