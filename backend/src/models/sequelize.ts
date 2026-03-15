import { Sequelize } from 'sequelize';
import config from '../config/index.js';
import logger from '../utils/logger.js';

const { database } = config;

const sequelize = new Sequelize(
  database.name,
  database.user,
  database.password,
  {
    host: database.host,
    port: database.port,
    dialect: database.dialect,
    logging: database.logging ? (msg: string) => logger.debug(msg) : false,
    pool: database.pool,
    define: {
      timestamps: true,
      underscored: true
    }
  }
);

// Test connection
export const testConnection = async (): Promise<boolean> => {
  try {
    await sequelize.authenticate();
    logger.info('Database connection established successfully');
    return true;
  } catch (error) {
    logger.error('Unable to connect to database:', error);
    return false;
  }
};

export const syncModels = async (force: boolean = false): Promise<void> => {
  try {
    // Import models
    const Candle = (await import('./Candle.js')).default;
    const User = (await import('./User.js')).default;
    
    // 🚨 SAFETY CHECK: Warn before force sync
    if (force) {
      const userCount = await User.count().catch(() => 0);
      logger.warn(`🚨 FORCE SYNC REQUESTED! This will DROP ALL TABLES!`);
      logger.warn(`🚨 ${userCount} users will be DELETED!`);
      logger.warn(`🚨 Set DB_SYNC=alter or DB_SYNC=none in .env to prevent data loss`);
      
      // Only allow force in development with explicit consent
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Force sync not allowed in production');
      }
      
      // Add delay to allow cancellation
      logger.warn('⏳ Force sync will proceed in 5 seconds... Press Ctrl+C to cancel');
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
    
    // Use alter if not forcing - this safely adds missing columns without deleting data
    const options = force ? { force: true } : { alter: true };
    
    logger.info(`🔄 Syncing models with: ${force ? 'FORCE (DANGER - DATA LOSS!)' : 'ALTER (Safe - preserves data)'}`);
    
    await sequelize.sync(options);
    logger.info(`✅ Models synchronized (${force ? 'FORCED - data lost!' : 'Altered - data preserved'})`);
  } catch (error) {
    logger.error('❌ Failed to sync models:', error);
    throw error;
  }
};

export default sequelize;