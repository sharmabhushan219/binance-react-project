import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { marketAPI, auth } from '@/services/api';

interface User {
  id: number;
  email: string;
  username: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth from localStorage
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedToken = localStorage.getItem('jwtToken');
        if (storedToken) {
          setToken(storedToken);
          // Try to fetch user profile
          try {
            const response = await marketAPI.getProfile();
            console.log('Fetched user profile on init',response);
            setUser(response.data.user);
          } catch (error) {
            console.warn('Token invalid or expired, clearing...');
            localStorage.removeItem('jwtToken');
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

 const login = async (email: string, password: string) => {
  try {
    const response = await marketAPI.login(email, password);
    const { token, user } = response.data;

    localStorage.setItem('jwtToken', token);
    localStorage.setItem('user', JSON.stringify(user));
    
    // ✅ This saves to 'jwtToken' key (correct!)
    auth.setToken(token);
    setToken(token);
    setUser(user);
    
    console.log('✅ Login successful');
    console.log('🔍 Token saved with key: jwtToken');
    
    // Verify it was saved
    console.log('Token in localStorage:', localStorage.getItem('jwtToken'));
    
  } catch (error: any) {
    console.error('Login failed:', error);
    throw error.response?.data?.message || 'Login failed';
  }
};

  const register = async (email: string, username: string, password: string) => {
    try {
      const response = await marketAPI.register(email, username, password);
      const { token, user } = response.data;

      //store token in localstorage
      localStorage.setItem('jwtToken', token);
      localStorage.setItem('user', JSON.stringify(user));
      console.log('Registration response:', response.data);
      
      // Auto-login after registration
      auth.setToken(token);
      setToken(token);
      setUser(user);
      
      console.log('Registration successful');
    } catch (error: any) {
      console.error('Registration failed:', error);
      throw error.response?.data?.message || 'Registration failed';
    }
  };

  const logout = () => {
    auth.clearToken();
    setToken(null);
    setUser(null);
    console.log('Logged out');
  };

  const value = {
    user,
    token,
    isLoading,
    login,
    register,
    logout,
    isAuthenticated: !!token,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};