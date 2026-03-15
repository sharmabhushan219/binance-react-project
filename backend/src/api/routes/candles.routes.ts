import { CandleController } from '../controllers/candle.controller.js';
import { ServerRoute } from '@hapi/hapi';
import Joi from 'joi';

const candleController = new CandleController();

export const candleRoutes: ServerRoute[] = [
  {
    method: 'GET',
    path: '/api/candles',
    handler: candleController.getCandles.bind(candleController),
    options: {
      description: 'Get candles with filters',
      notes: 'Returns candles based on symbol, timeframe, date range',
      tags: ['api', 'candles'],
      // ✅ NO auth section here
      validate: {
        query: Joi.object({
          symbol: Joi.string().optional(),
          timeframe: Joi.string().optional(),
          limit: Joi.number().integer().min(1).max(1000).default(100).optional(),
          startTime: Joi.date().iso().optional(),
          endTime: Joi.date().iso().optional()
        })
      }
    }
  },
  {
    method: 'GET',
    path: '/api/candles/latest',
    handler: candleController.getLatestCandle.bind(candleController),
    options: {
      description: 'Get latest candle for a symbol',
      notes: 'Returns the most recent candle for the specified symbol and timeframe',
      tags: ['api', 'candles'],
      // ✅ NO auth section here
      validate: {
        query: Joi.object({
          symbol: Joi.string().default('BTCUSDT').optional(),
          timeframe: Joi.string().default('1m').optional()
        })
      }
    }
  },
  {
    method: 'GET',
    path: '/api/candles/{id}',
    handler: candleController.getCandleById.bind(candleController),
    options: {
      description: 'Get candle by ID',
      notes: 'Returns a specific candle by its database ID',
      tags: ['api', 'candles'],
      // ✅ NO auth section here
      validate: {
        params: Joi.object({
          id: Joi.string().required()
        })
      }
    }
  }
];