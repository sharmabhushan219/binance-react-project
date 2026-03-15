import { ServerRoute } from '@hapi/hapi';
import { validateToken, requireRole } from '../middleware/auth.middleware.js';

export const protectedRoutes: ServerRoute[] = [
  // Admin only route
  {
    method: 'GET',
    path: '/api/admin/dashboard',
    handler: async (request, h) => {
      const auth = (request.pre as any)?.auth;
      return h.response({
        success: true,
        message: 'Welcome to admin dashboard',
        user: auth?.user
      }).code(200);
    },
    options: {
      description: 'Admin dashboard',
      notes: 'Accessible only by admin users',
      tags: ['api', 'admin'],
      pre: [
        { method: validateToken, assign: 'auth' }, // First validate token
        { method: requireRole(['admin']) } // Then check role
      ]
    }
  },

  // User profile route (any authenticated user)
  {
    method: 'GET',
    path: '/api/user/profile',
    handler: async (request, h) => {
      const auth = (request.pre as any)?.auth;
      return h.response({
        success: true,
        message: 'User profile data',
        user: auth?.user
      }).code(200);
    },
    options: {
      description: 'User profile',
      notes: 'Accessible by authenticated users',
      tags: ['api', 'user'],
      pre: [
        { method: validateToken, assign: 'auth' } // Only need authentication, no role check
      ]
    }
  }
];