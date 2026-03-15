import { Op } from 'sequelize';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import User from '../../models/User.js';
import config from '../../config/index.js';
import logger from '../../utils/logger.js';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData extends LoginCredentials {
  username: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: {
    id: number;
    email: string;
    username: string;
    role: string;
  };
  message?: string;
}

export class AuthService {
  private jwtSecret: string;
  private tokenExpiry: number;

  constructor() {
    // 🚨 SECURITY: Require JWT_SECRET to be set explicitly
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET environment variable is required. Set it in your .env file.');
    }
    this.jwtSecret = jwtSecret; // TypeScript now knows jwtSecret is string (not undefined)
    this.tokenExpiry = parseInt(process.env.JWT_EXPIRY || '604800', 10);
  }

  async register(userData: RegisterData): Promise<AuthResponse> {
    try {
      // Normalize email to lowercase for consistency
      const email = userData && userData.email && userData.email.toLowerCase().trim();
      const username = userData.username.trim();
      
      const existingUser = await User.findOne({
        where: {
          [Op.or]: [
            { email: email },
            { username: username }
          ]
        }
      });

      if (existingUser) {
        const field =  existingUser.email && existingUser.email.toLowerCase() === email ? 'email' : 'username';
        logger.warn(`Registration failed: ${field} already exists: ${field === 'email' ? email : username}`);
        return {
          success: false,
          message: `User with this ${field} already exists`
        };
      }

      const user = await User.create({
        email: email,
        username: username,
        password: userData.password,
        role: 'user',
        isActive: true
      });

      const token = this.generateToken(user);

      logger.info(`New user registered: ${user.id} (${user.email})`);

      return {
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          role: user.role
        }
      };
    } catch (error: any) {
      logger.error('Registration error:', error);
      
      // Handle Sequelize unique constraint errors
      if (error.name === 'SequelizeUniqueConstraintError') {
        const field = error.errors?.[0]?.path || 'field';
        return {
          success: false,
          message: `User with this ${field} already exists`
        };
      }
      
      return {
        success: false,
        message: error.message || 'Registration failed'
      };
    }
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      // Normalize email to lowercase for case-insensitive lookup
      const email = credentials && credentials.email && credentials.email.toLowerCase().trim();
      
      const user = await User.findOne({
        where: { email: email }
      });

      console.log('User found:', user);

      if (!user) {
        logger.warn(`Login attempt failed: User not found for email: ${email}`);
        return {
          success: false,
          message: 'Invalid email or password'
        };
      }

      // Log user state for debugging
      logger.debug(`Login attempt for user ${user.id}: isActive=${user.isActive}, type=${typeof user.isActive}`);

      // Check if account is active
      // Sequelize should handle boolean conversion, but use explicit check for safety
      if (user && !user.isActive) {
        console.log('User is inactive:', user.isActive);
        logger.warn(`Login attempt failed: Account deactivated for user: ${user.id} (isActive value: ${user.isActive}, type: ${typeof user.isActive})`);
        return {
          success: false,
          message: 'Account is deactivated'
        };
      }

      // Check if password is hashed (starts with bcrypt prefix)
      if (!user.password || !user.password.startsWith('$2')) {
        logger.error(`Login error: User ${user.id} has invalid password hash`);
        return {
          success: false,
          message: 'Account error. Please contact support.'
        };
      }

      const isValidPassword = await bcrypt.compare(credentials.password, user.password);
      
      if (!isValidPassword) {
        logger.warn(`Login attempt failed: Invalid password for user: ${user.id}`);
        return {
          success: false,
          message: 'Invalid email or password'
        };
      }

      // Update lastLogin without modifying other fields
      // Use Model.update() instead of instance.save() to avoid triggering hooks
      // that might affect other fields like isActive
      try {
        await User.update(
          { lastLogin: new Date() },
          { where: { id: user.id } }
        );
        
        // Reload user to get updated lastLogin (fresh from database)
        await user.reload();
        
        // Double-check isActive is still true after reload (safety check)
        // This is a defensive check in case something went wrong with the update
        if (!user.isActive) {
          logger.error(`CRITICAL: User ${user.id} isActive is false after lastLogin update! Value: ${user.isActive}, type: ${typeof user.isActive}`);
          logger.error(`This should not happen - isActive should not change when updating lastLogin`);
          // Re-activate the account if it was accidentally deactivated
          await User.update(
            { isActive: true },
            { where: { id: user.id } }
          );
          await user.reload();
          logger.warn(`Re-activated user ${user.id} account`);
        }
      } catch (updateError: any) {
        logger.error(`Error updating lastLogin for user ${user.id}:`, updateError);
        // Don't fail login if lastLogin update fails - it's not critical
      }

      const token = this.generateToken(user);

      logger.info(`User ${user.id} (${user.email}) logged in successfully`);

      return {
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          role: user.role
        }
      };
    } catch (error: any) {
      logger.error('Login error:', error);
      return {
        success: false,
        message: error.message || 'Login failed'
      };
    }
  }

  async validateToken(token: string): Promise<any> {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as any;
      return decoded;
    } catch (error) {
      return null;
    }
  }

  private generateToken(user: User): string {
    const payload = {
      userId: user.id,
      email: user.email,
      username: user.username,
      role: user.role
    };

    return jwt.sign(payload, this.jwtSecret, { 
      expiresIn: this.tokenExpiry 
    });
  }

  async getUserById(userId: number): Promise<User | null> {
    return await User.findByPk(userId);
  }
}
