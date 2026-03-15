import { Request, ResponseToolkit } from '@hapi/hapi';
import Boom from '@hapi/boom';
import jwt from 'jsonwebtoken';
import User from '../../models/User.js';
import logger from '../../utils/logger.js';

// 🚨 SECURITY: Require JWT_SECRET to be set explicitly
const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required. Set it in your .env file.');
  }
  return secret;
};

const JWT_SECRET = getJwtSecret();

export const validateToken = async (request: Request, h: ResponseToolkit) => {
  try {
    const authHeader = request.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw Boom.unauthorized('No token provided');
    }

    const token = authHeader.split(' ')[1];
    
    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    
    if (!decoded || !decoded.userId) {
      throw Boom.unauthorized('Invalid token payload');
    }
    
    // Check if user still exists and is active
    const user = await User.findByPk(decoded.userId);
    
    if (!user) {
      logger.warn(`Token validation failed: User ${decoded.userId} not found in database`);
      throw Boom.unauthorized('User not found');
    }
    
    if (!user.isActive) {
      logger.warn(`Token validation failed: User ${decoded.userId} account is deactivated`);
      throw Boom.unauthorized('Account is deactivated');
    }

    // Attach user info to request for backward compatibility
    (request as any).user = user;
    
    // Return user object to be assigned to request.pre.auth
    // When using pre: [{ method: validateToken, assign: 'auth' }], 
    // the return value is assigned to request.pre.auth
    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
        lastLogin: user.lastLogin
      },
      userId: user.id
    };
  } catch (error: any) {
    // Re-throw Boom errors as-is
    if (error.isBoom) {
      throw error;
    }
    
    // Handle specific JWT errors
    if (error.name === 'TokenExpiredError') {
      throw Boom.unauthorized('Token expired');
    }
    if (error.name === 'JsonWebTokenError') {
      throw Boom.unauthorized('Invalid token');
    }
    
    // Log unexpected errors and throw generic message
    throw Boom.unauthorized('Authentication failed');
  }
};

/**
 * Middleware factory that creates a role-based authorization pre-handler
 * @param allowedRoles - Array of roles that are allowed to access the route
 * @returns Pre-handler function that checks if user has required role
 * 
 * Usage:
 * ```typescript
 * pre: [
 *   { method: validateToken, assign: 'auth' }, // Must run first
 *   { method: requireRole(['admin']) }
 * ]
 * ```
 */
export const requireRole = (allowedRoles: string[]) => {
  return async (request: Request, h: ResponseToolkit) => {
    try {
      // Get authenticated user from pre-handler
      // This assumes validateToken has already run and set request.pre.auth
      const auth = (request.pre as any)?.auth;
      
      if (!auth || !auth.user) {
        throw Boom.unauthorized('Authentication required');
      }

      const userRole = auth.user.role;

      // Check if user's role is in the allowed roles list
      if (!allowedRoles.includes(userRole)) {
        logger.warn(
          `Access denied: User ${auth.user.id} (${auth.user.email}) with role '${userRole}' ` +
          `attempted to access resource requiring roles: [${allowedRoles.join(', ')}]`
        );
        throw Boom.forbidden(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
      }

      // User has required role, continue
      return h.continue;
    } catch (error: any) {
      // Re-throw Boom errors as-is
      if (error.isBoom) {
        throw error;
      }
      
      logger.error('Role check error:', error);
      throw Boom.forbidden('Access denied');
    }
  };
};