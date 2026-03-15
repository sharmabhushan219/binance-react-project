import dotenv from 'dotenv';

dotenv.config();

interface DatabaseConfig {
  host: string;
  port: number;
  name: string;
  user: string;
  password: string;
  dialect: 'mysql' | 'postgres' | 'sqlite' | 'mariadb' | 'mssql';
  logging: boolean;
  pool: {
    max: number;
    min: number;
    acquire: number;
    idle: number;
  };
}

interface BinanceConfig {
  wsUrl: string;
  apiUrl: string;
  symbols: string[];
  intervals: string[];
}

interface ServerConfig {
  port: number;
  env: string;
  corsOrigins: string[];
}

interface LoggingConfig {
  level: string;
  file: string;
}

interface AppConfig {
  database: DatabaseConfig;
  binance: BinanceConfig;
  server: ServerConfig;
  logging: LoggingConfig;
}

const config: AppConfig = {
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    name: process.env.DB_NAME || 'trading',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development',
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  },
  binance: {
    wsUrl: 'wss://stream.binance.com:9443/ws',
    apiUrl: 'https://api.binance.com/api/v3',
    symbols: (process.env.BINANCE_SYMBOLS || 'BTCUSDT,ETHUSDT,BNBUSDT').split(','),
    intervals: (process.env.BINANCE_INTERVALS || '1m,5m,15m,1h,4h,1d').split(',')
  },
  server: {
    port: parseInt(process.env.PORT || '3000'),
    env: process.env.NODE_ENV || 'development',
    corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000', 'http://localhost:5173']
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || 'logs/app.log'
  }
};

export default config;