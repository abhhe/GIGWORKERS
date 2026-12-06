import { app } from './app';
import { env } from './config/env';
import { checkDatabaseConnection, prisma } from './utils/db';
import { logger } from './utils/logger';

async function startServer() {
  const dbOk = await checkDatabaseConnection();
  if (!dbOk) {
    logger.error('database_connection_failed', { databaseUrl: 'configured' });
    process.exit(1);
  }

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    logger.info('server_started', {
      port: env.PORT,
      nodeEnv: env.NODE_ENV,
      persistentDisk: env.IS_PERSISTENT_DISK,
      docsUrl: `http://localhost:${env.PORT}/api/v1/docs`,
    });
  });

  const shutdown = async () => {
    logger.info('server_shutting_down');
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
