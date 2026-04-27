import app from './app.js';
import { env } from './config/env.js';
import logger from './config/logger.js';
import { prisma } from './config/database.js';

const start = async () => {
  try {
    await prisma.$connect();
    logger.info('🚀 Database connected successfully');

    app.listen(env.PORT as any,env.HOST,() => {
      logger.info(`🚀 Server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
    });
  } catch (error) {
    logger.error('Error starting server:', error);
    process.exit(1);
  }
};

start();
