import { ServerRoute } from '@hapi/hapi';
import { AuthController } from '../controllers/auth.controller.js';
import { validateToken } from '../middleware/auth.middleware.js';

const authController = new AuthController();

export const authRoutes: ServerRoute[] = [
  // Register (Public)
  {
    method: 'POST',
    path: '/api/auth/register',
    handler: authController.register.bind(authController),
    options: {
      auth: false, // Explicitly public
      description: 'Register a new user',
      notes: 'Creates a new user account',
      tags: ['api', 'auth'],
      validate: {
        payload: AuthController.getRegisterSchema()
      }
    }
  },

  // Login (Public)
  {
    method: 'POST',
    path: '/api/auth/login',
    handler: authController.login.bind(authController),
    options: {
      auth: false, // Explicitly public
      description: 'Login user',
      notes: 'Authenticates user and returns JWT token',
      tags: ['api', 'auth'],
      validate: {
        payload: AuthController.getLoginSchema()
      }
    }
  },

  // Get profile (Protected - uses validateToken middleware)
  {
    method: 'GET',
    path: '/api/auth/profile',
    handler: authController.getProfile.bind(authController),
    options: {
      pre: [{ method: validateToken, assign: 'auth' }], // ← This runs the validateToken middleware
      description: 'Get user profile',
      notes: 'Returns authenticated user profile information',
      tags: ['api', 'auth']
    }
  },

  // Logout (Protected)
  {
    method: 'POST',
    path: '/api/auth/logout',
    handler: (request, h) => {
      return h.response({
        success: true,
        message: 'Logout successful'
      }).code(200);
    },
    options: {
      pre: [{ method: validateToken, assign: 'auth' }], // ← This runs the validateToken middleware
      description: 'Logout user',
      notes: 'Invalidates user session (client should remove token)',
      tags: ['api', 'auth']
    }
  }
];