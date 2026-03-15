import { Request, ResponseToolkit, Lifecycle } from '@hapi/hapi';
import Boom from '@hapi/boom';
import logger from '../../utils/logger.js';

export const errorHandler = {
  name: 'errorHandler',
  version: '1.0.0',
  register: async function (server: any, options: any) {
    server.ext('onPreResponse', (request: Request, h: ResponseToolkit) => {
      const response = request.response;
      
      // Log all errors
      if (response instanceof Error) {
        logger.error('Request error:', {
          path: request.path,
          method: request.method,
          error: response.message,
          stack: response.stack
        });
      }
      
      // Handle Sequelize validation errors
      if (response instanceof Error && 'name' in response && response.name === 'SequelizeValidationError') {
        const validationError = response as any;
        return h.response({
          error: 'Validation Error',
          message: validationError.errors?.map((err: any) => err.message) || validationError.message,
          timestamp: new Date().toISOString()
        }).code(400);
      }
      
      return h.continue;
    });
  }
};