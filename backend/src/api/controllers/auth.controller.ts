import { Request, ResponseToolkit } from '@hapi/hapi';
import Boom from '@hapi/boom';
import { AuthService, LoginCredentials, RegisterData } from '../../services/auth/auth.service.js';
import Joi from 'joi';

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  async register(request: Request, h: ResponseToolkit) {
    try {
      const userData: RegisterData = request.payload as RegisterData;
      
      const result = await this.authService.register(userData);
      
      if (!result.success) {
        throw Boom.badRequest(result.message || 'Registration failed');
      }

      return h.response({
        success: true,
        token: result.token,
        user: result.user,
        message: 'Registration successful'
      }).code(201);
    } catch (error: any) {
      if (error.isBoom) throw error;
      
      throw Boom.badImplementation('Registration failed', error);
    }
  }

  async login(request: Request, h: ResponseToolkit) {
    try {
      const credentials: LoginCredentials = request.payload as LoginCredentials;
      
      const result = await this.authService.login(credentials);
      
      if (!result.success) {
        throw Boom.unauthorized(result.message || 'Invalid credentials');
      }

      return h.response({
        success: true,
        token: result.token,
        user: result.user,
        message: 'Login successful'
      }).code(200);
    } catch (error: any) {
      if (error.isBoom) throw error;
      
      throw Boom.badImplementation('Login failed', error);
    }
  }

  async getProfile(request: Request, h: ResponseToolkit) {
    try {
      // Get user from pre-handler (validateToken)
      // The validateToken middleware returns an object that gets assigned to request.pre.auth
      const auth = (request.pre as any)?.auth;
      
      if (!auth || !auth.user) {
        throw Boom.unauthorized('No authentication credentials found');
      }

      const user = auth.user;

      return h.response({
        success: true,
        user: user,
        message: 'Profile retrieved successfully'
      }).code(200);
    } catch (error: any) {
      if (error.isBoom) throw error;
      throw Boom.badImplementation('Failed to fetch profile', error);
    }
  }

  // Validation schemas
  static getRegisterSchema() {
    return Joi.object({
      email: Joi.string().email().required(),
      username: Joi.string().min(3).max(50).required(),
      password: Joi.string().min(6).required()
    });
  }

  static getLoginSchema() {
    return Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().required()
    });
  }
}