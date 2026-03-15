// REPLACE THE ENTIRE FILE with this:
import { Request, ResponseToolkit } from '@hapi/hapi';
import Boom from '@hapi/boom';
import Candle from '../../models/Candle.js';
import logger from '../../utils/logger.js';

export class CandleController {
  /**
   * Get candles with filters
   */
  async getCandles(request: Request, h: ResponseToolkit) {
    try {
      const { symbol, timeframe, limit = '100', startTime, endTime } = request.query;
      
      const where: any = {};
      
      if (symbol) where.symbol = symbol;
      if (timeframe) where.timeframe = timeframe;
      if (startTime || endTime) {
        where.timestamp = {};
        if (startTime) where.timestamp.$gte = new Date(startTime as string);
        if (endTime) where.timestamp.$lte = new Date(endTime as string);
      }
      
      const candles = await Candle.findAll({
        where,
        order: [['timestamp', 'DESC']],
        limit: parseInt(limit as string, 10),
        raw: true
      });
      
      return h.response({
        success: true,
        count: candles.length,
        data: candles
      }).code(200);
    } catch (error: any) {
      logger.error('Error fetching candles:', error);
      throw Boom.badImplementation('Failed to fetch candles', error);
    }
  }

  /**
   * Get latest candle for a symbol
   */
  async getLatestCandle(request: Request, h: ResponseToolkit) {
    try {
      const { symbol = 'BTCUSDT', timeframe = '1m' } = request.query;
      
      const candle = await Candle.findOne({
        where: { symbol, timeframe },
        order: [['timestamp', 'DESC']],
        raw: true
      });
      
      if (!candle) {
        throw Boom.notFound('No candle found');
      }
      
      return h.response({
        success: true,
        data: candle
      }).code(200);
    } catch (error: any) {
      if (error.isBoom) throw error;
      
      logger.error('Error fetching latest candle:', error);
      throw Boom.badImplementation('Failed to fetch latest candle', error);
    }
  }

  /**
   * Get candle by ID
   */
  async getCandleById(request: Request, h: ResponseToolkit) {
    try {
      const { id } = request.params;
      
      const candle = await Candle.findByPk(id, { raw: true });
      
      if (!candle) {
        throw Boom.notFound('Candle not found');
      }
      
      return h.response({
        success: true,
        data: candle
      }).code(200);
    } catch (error: any) {
      if (error.isBoom) throw error;
      
      logger.error('Error fetching candle by ID:', error);
      throw Boom.badImplementation('Failed to fetch candle', error);
    }
  }
}