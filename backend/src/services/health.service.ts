import sequelize from '../models/sequelize.js';
import logger from '../utils/logger.js';

export interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  timestamp: Date;
  checks: {
    database: boolean;
    memoryUsage: {
      rss: number;
      heapTotal: number;
      heapUsed: number;
      external: number;
    };
    uptime: number;
  };
}

export class HealthService {
  private startTime: Date;

  constructor() {
    this.startTime = new Date();
  }

  async getStatus(): Promise<HealthStatus> {
    const databaseCheck = await this.checkDatabase();
    const memoryUsage = process.memoryUsage();
    const uptime = process.uptime();

    const checks = {
      database: databaseCheck,
      memoryUsage: {
        rss: Math.round(memoryUsage.rss / 1024 / 1024), // MB
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
        external: Math.round(memoryUsage.external / 1024 / 1024), // MB
      },
      uptime: Math.round(uptime)
    };

    const allChecksPass = Object.values(checks).every(check => 
      typeof check === 'boolean' ? check : true
    );

    return {
      status: allChecksPass ? 'healthy' : 'unhealthy',
      timestamp: new Date(),
      checks
    };
  }

  private async checkDatabase(): Promise<boolean> {
    try {
      await sequelize.authenticate();
      return true;
    } catch (error) {
      logger.error('Database health check failed:', error);
      return false;
    }
  }

  getStartTime(): Date {
    return this.startTime;
  }

  getUptime(): number {
    return (new Date().getTime() - this.startTime.getTime()) / 1000;
  }
}

export default HealthService;