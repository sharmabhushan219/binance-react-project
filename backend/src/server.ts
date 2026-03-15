import Hapi, { Request, ResponseToolkit } from '@hapi/hapi';
import * as Boom from '@hapi/boom';
import Joi from 'joi';
import config from './config/index.js';
import logger from './utils/logger.js';
import { testConnection, syncModels } from './models/sequelize.js';
import { syncCandleModel } from './models/Candle.js';
import BinanceService from './services/market/binance.service.js';
import routes from './api/routes/index.js';
import { MarketDataServer } from './ws/server.js';

export class Server {
  private hapiServer: Hapi.Server;
  private marketDataServer: MarketDataServer | null;
  private binanceService: BinanceService;

  constructor() {
    // Create Hapi.js server
    this.hapiServer = Hapi.server({
      port: config.server.port,
      host: config.server.env === 'production' ? '0.0.0.0' : 'localhost',
      routes: {
        cors: {
          origin: config.server.corsOrigins,
          credentials: true
        },
        validate: {
          failAction: async (request: Request, h: ResponseToolkit, err?: Error) => {
            // Log the error object with all properties
            logger.error('Validation error: %o', err);

            // Format the error message for response
            let errorMessage = 'Invalid request payload';
            if (err && 'isJoi' in err) {
              const validationError = err as any;
              errorMessage = validationError.details.map((d: any) => d.message).join(', ');
            } else if (err) {
              errorMessage = err.message;
            }

            throw Boom.badRequest(errorMessage);
          }
        }
      }
    });

    // Configure Joi validator
    this.hapiServer.validator(Joi);

    // Initialize services
    this.marketDataServer = null;
    this.binanceService = new BinanceService();
  }

  private async initializePlugins(): Promise<void> {
    this.hapiServer.ext('onPreResponse', (request: Request, h: ResponseToolkit) => {
      const response = request.response;

      if (response instanceof Error && 'isBoom' in response) {
        const boomError = response as Boom.Boom;
        return h.response({
          error: boomError.output.payload.error,
          message: boomError.message,
          timestamp: new Date().toISOString()
        }).code(boomError.output.statusCode);
      }

      return h.continue;
    });
  }

  private async initializeRoutes(): Promise<void> {
    // Health check
    this.hapiServer.route({
      method: 'GET',
      path: '/health',
      handler: async (request: Request, h: ResponseToolkit) => {
        try {
          const dbConnected = await testConnection();
          return h.response({
            status: 'healthy',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            database: dbConnected ? 'connected' : 'disconnected',
            websocket: {
              clients: this.marketDataServer?.getClientCount() || 0,
              path: '/ws'
            },
            environment: config.server.env
          }).code(200);
        } catch (error: any) {
          throw Boom.badImplementation('Health check failed', error);
        }
      }
    });

    // WebSocket info endpoint
    this.hapiServer.route({
      method: 'GET',
      path: '/ws-info',
      handler: (request: Request, h: ResponseToolkit) => {
        return h.response({
          endpoint: `ws://localhost:${config.server.port}/ws`,
          clients: this.marketDataServer?.getClientCount() || 0,
          supportedMessages: ['subscribe', 'unsubscribe'],
          timestamp: new Date().toISOString()
        }).code(200);
      }
    });

    // API routes
    this.hapiServer.route({
      method: 'GET',
      path: '/api',
      handler: (request: Request, h: ResponseToolkit) => {
        return h.response({
          message: 'Trading Data API',
          endpoints: {
            candles: '/api/candles',
            auth: '/api/auth',
            health: '/health',
            wsInfo: '/ws-info'
          },
          timestamp: new Date().toISOString()
        }).code(200);
      }
    });

    // Register ALL routes from routes/index.ts
    this.hapiServer.route(routes);

    // 404 handler
    this.hapiServer.route({
      method: '*',
      path: '/{any*}',
      handler: (request: Request, h: ResponseToolkit) => {
        throw Boom.notFound(`Route not found: ${request.path}`);
      }
    });
  }

  private async initializeDatabase(): Promise<void> {
    try {
      const isConnected = await testConnection();
      if (!isConnected) {
        throw new Error('Failed to connect to database');
      }

      // 🚨 CRITICAL: Database sync configuration
      // NEVER use force=true by default - it will DELETE ALL DATA
      // Options:
      // - DB_SYNC=none (default): No sync - tables must exist, safest option
      // - DB_SYNC=alter: Safe sync - adds missing columns, preserves data
      // - DB_SYNC=force: DANGEROUS - drops and recreates all tables, deletes all data (only if explicitly set)
      const syncMode = process.env.DB_SYNC || 'none';
      const forceSync = syncMode === 'force' && process.env.NODE_ENV !== 'production';
      
      if (syncMode === 'force') {
        if (process.env.NODE_ENV === 'production') {
          throw new Error('⚠️  FORCE SYNC not allowed in production! This would DELETE ALL DATA!');
        }
        logger.warn('⚠️  FORCE SYNC ENABLED - This will DELETE ALL DATA!');
        logger.warn('⚠️  Set DB_SYNC=alter or DB_SYNC=none in .env to preserve data');
      } else if (syncMode === 'alter') {
        logger.info('✅ Using ALTER sync mode - Data will be preserved, missing columns will be added');
      } else {
        logger.info('✅ Database sync disabled (DB_SYNC=none) - Tables must exist manually');
      }

      // Only sync if mode is specified
      if (syncMode !== 'none') {
        await syncCandleModel(forceSync);
        await syncModels(forceSync);
      } else {
        logger.info('⏭️  Skipping database sync (DB_SYNC=none)');
      }
      
      logger.info('✅ Database initialized');
    } catch (error) {
      logger.error('❌ Database initialization failed:', error);
      throw error;
    }
  }

  private async initializeMarketData(): Promise<void> {
    try {
      await this.binanceService.subscribeMultiple(
        config.binance.symbols,
        config.binance.intervals
      );
      logger.info(`✅ Market data for ${config.binance.symbols.length} symbols`);

      this.setupBinanceWebSocketBroadcast();
    } catch (error) {
      logger.error('❌ Market data initialization failed:', error);
    }
  }

  private setupBinanceWebSocketBroadcast(): void {
    logger.info('📡 WebSocket server ready for broadcasting');
  }

  public async start(): Promise<void> {
    try {
      await this.initializePlugins();
      await this.initializeDatabase();
      await this.initializeRoutes();

      // Start Hapi server first
      await this.hapiServer.start();
      
      // Initialize WebSocket server with Hapi's internal HTTP server
      this.marketDataServer = new MarketDataServer(this.hapiServer.listener);

      this.initializeMarketData().catch(error => {
        logger.warn('Market data delayed:', error);
      });

      this.setupGracefulShutdown();
      
      logger.info(`🚀 Server running on port ${config.server.port}`);
      logger.info(`📊 Health: http://localhost:${config.server.port}/health`);
      logger.info(`📡 WebSocket: ws://localhost:${config.server.port}/ws`);
      logger.info(`📈 API: http://localhost:${config.server.port}/api`);
      logger.info(`🔐 Auth: http://localhost:${config.server.port}/api/auth`);
      logger.info(`🌍 Environment: ${config.server.env}`);
    } catch (error) {
      logger.error('❌ Failed to start server:', error);
      process.exit(1);
    }
  }

  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string) => {
      logger.info(`\n🛑 Received ${signal}, starting graceful shutdown...`);

      await this.hapiServer.stop().catch(err => {
        logger.error('Error stopping Hapi server:', err);
      });

      if (typeof this.binanceService.disconnectAll === 'function') {
        this.binanceService.disconnectAll();
      }

      if (this.marketDataServer) {
        this.marketDataServer.close();
      }

      logger.info('✅ Graceful shutdown completed');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }

  public getHapiServer(): Hapi.Server {
    return this.hapiServer;
  }
}

export const createServer = (): Server => {
  return new Server();
};
