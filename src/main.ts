import 'dotenv/config';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createApp } from './app';
import { PrismaService } from './prisma/prisma.service';

async function main() {
  const prisma = new PrismaService();
  const port = Number(process.env.PORT) || 3000;
  const host = '0.0.0.0';

  try {
    const server = createServer(createApp(prisma));
    await prisma.$connect();
    await once(server.listen(port, host), 'listening');
    console.log(`Conduit API listening on http://${host}:${port}`);

    let stopping = false;
    const shutdown = () => {
      if (stopping) return;
      stopping = true;
      server.close((error) => {
        prisma
          .$disconnect()
          .then(() => {
            if (error) throw error;
          })
          .catch((error: unknown) => {
            console.error('Failed to stop Conduit API:', error);
            process.exitCode = 1;
          });
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    await prisma.$disconnect();
    throw error;
  }
}

void main().catch((error: unknown) => {
  console.error('Failed to start Conduit API:', error);
  process.exitCode = 1;
});
