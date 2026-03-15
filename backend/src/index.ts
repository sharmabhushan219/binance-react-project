import { createServer } from './server.js';
import logger from './utils/logger.js';

async function bootstrap() {
  try {
    const server = createServer();
    await server.start();
  } catch (error: any) {
    logger.error('Failed to bootstrap application:', error);
    process.exit(1);
  }
}

// Start the application
bootstrap();