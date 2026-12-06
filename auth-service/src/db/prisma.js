import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';
import logger from '#utils/logger.js'; 

dotenv.config();

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  // PrismaPg forwards these to the underlying pg Pool for zombie query handling.
  statement_timeout: parseInt(process.env.DB_STATEMENT_TIMEOUT_MS || '30000', 10),
  idle_in_transaction_session_timeout: parseInt(process.env.DB_IDLE_TX_TIMEOUT_MS || '60000', 10),
  query_timeout: parseInt(process.env.DB_QUERY_TIMEOUT_MS || '30000', 10),
});

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: ['warn', 'error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

const shutdown = async (signal) => {

  logger.info(`Received shutdown signal: ${signal}`);
  try {
    await prisma.$disconnect();
    process.exit(0);
  } catch (err) {
    logger.error(`Error during Prisma shutdown: ${err}`);
    process.exit(1);
  }
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

process.on('uncaughtException', async (err) => {
  console.error('Uncaught Exception:', err);
  await shutdown('uncaughtException');
});

process.on('unhandledRejection', async (reason) => {
  console.error('Unhandled Rejection:', reason);
  await shutdown('unhandledRejection');
});

export default prisma;
