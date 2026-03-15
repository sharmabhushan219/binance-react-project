import axios, { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { Candle, HealthStatus, SystemInfo, ApiResponse } from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
type StreamKey = `${string}_${string}`;

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 🔐 REQUEST INTERCEPTOR: Add JWT token to all requests
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Get token from localStorage (or your auth store)
    const token = localStorage.getItem('jwtToken');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// RESPONSE INTERCEPTOR: Handle errors
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    // Handle 401 Unauthorized specifically
    if (error.response?.status === 401) {
      console.warn('Authentication required or token expired');
      // Optional: Redirect to login page or refresh token
      // window.location.href = '/login';
    }
    
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

export interface GetCandlesParams {
  symbol?: string;
  timeframe?: string;
  limit?: number;
  startTime?: string;
  endTime?: string;
}
interface WsCandleMessage {
  symbol: string;
  timeframe: string;
  candle: Candle;
}
export const marketAPI = {
  // Health check (no auth required)
  getHealth: (): Promise<AxiosResponse<HealthStatus>> => 
    api.get<HealthStatus>('/health'),
  
  // Candles (require auth)
  getCandles: (params?: GetCandlesParams): Promise<AxiosResponse<ApiResponse<Candle[]>>> => 
    api.get<ApiResponse<Candle[]>>('/api/candles', { params }),
  
  getLatestCandle: (symbol: string = 'BTCUSDT', timeframe: string = '1m'): Promise<AxiosResponse<ApiResponse<Candle>>> => 
    api.get<ApiResponse<Candle>>('/api/candles/latest', { params: { symbol, timeframe } }),
  
  // System info (no auth required)
  getSystemInfo: (): Promise<AxiosResponse<SystemInfo>> => 
    api.get<SystemInfo>('/api'),
  
  // Stats (require auth)
  getStats: (): Promise<AxiosResponse<any>> => 
    api.get('/api/stats'),

  // 🔐 AUTH METHODS
  login: (email: string, password: string): Promise<AxiosResponse<any>> =>
    api.post('/api/auth/login', { email, password }),

  register: (email: string, username: string, password: string): Promise<AxiosResponse<any>> =>
    api.post('/api/auth/register', { email, username, password }),

  getProfile: (): Promise<AxiosResponse<any>> =>
    api.get('/api/auth/profile'),
};

// Auth helper functions
export const auth = {
  // Save token after login
  setToken: (token: string): void => {
    localStorage.setItem('jwtToken', token);
    // Also set it in axios defaults for immediate use
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  },

  // Get current token
  getToken: (): string | null => {
    return localStorage.getItem('jwtToken');
  },

  // Remove token (logout)
  clearToken: (): void => {
    localStorage.removeItem('jwtToken');
    localStorage.removeItem('user');
    delete api.defaults.headers.common['Authorization'];
  },

  // Check if user is authenticated
  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('jwtToken');
  },
};

// WebSocket service
export const createWebSocketConnection = (
  symbols: string[] = ['BTCUSDT'],
  onMessage: (data: any) => void
): WebSocket => {
  const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3000/ws';
  const ws = new WebSocket(wsUrl);
  
  ws.onopen = (): void => {
    console.log('WebSocket connected');
    ws.send(JSON.stringify({
      type: 'subscribe',
      symbols: symbols
    }));
  };
  
  ws.onmessage = (event: MessageEvent): void => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  };
  
  ws.onerror = (error: Event): void => {
    console.error('WebSocket error:', error);
  };
  
  ws.onclose = (): void => {
    console.log('WebSocket disconnected');
  };
  
  return ws;
};

export class WebSocketService {
  private ws: WebSocket | null = null;
  private subscriptions: Set<StreamKey> = new Set();
  private listeners = new Map<StreamKey, (candle: Candle) => void>();

  constructor(private readonly url: string) {}
  
  private onMessageCallback: ((data: any) => void) | null = null;

  private connect(){
    if(this.ws)return;
    this.ws=new WebSocket(this.url);
    this.ws.onopen=()=>{
      this.subscriptions.forEach(key=>{
        const[symbol,timeframe]=key.split('_');
        this.sendSubscribe(symbol, timeframe);
      });
    };
     this.ws.onmessage = this.handleMessage;
  }
  // connect(symbols: string[] = ['BTCUSDT']) {
  //   if (this.ws) return;
    
  //   const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3000/ws';
  //   this.ws = new WebSocket(wsUrl);
    
  //   this.ws.onopen = () => {
  //     console.log('WebSocket connected');
  //     this.ws?.send(JSON.stringify({
  //       type: 'subscribe',
  //       symbols
  //     }));
  //   };

  //   this.ws.onmessage = (event) => {
  //     try {
  //       const data = JSON.parse(event.data);
  //       if (this.onMessageCallback) {
  //         this.onMessageCallback(data);
  //       }
  //     } catch (error) {
  //       console.error('WebSocket message error:', error);
  //     }
  //   };

  //   this.ws.onclose = () => {
  //     console.log('WebSocket disconnected');
  //     this.ws = null;
  //     setTimeout(() => this.connect(symbols), 3000);
  //   };

  //   this.ws.onerror = (error) => {
  //     console.error('WebSocket error:', error);
  //   };
  // }

  subscribe(
    symbol: string, 
    timeframe: string, 
    callback: (candle: Candle) => void
  ){
    this.connect();
    const key=this.getStreamKey(symbol, timeframe);
    this.subscriptions.add(key);
    this.listeners.set(key, callback);
    this.sendSubscribe(symbol, timeframe);
  };

  unsubscribe(symbol: string, timeframe: string) {
  const key = this.getStreamKey(symbol, timeframe);
  if (!this.subscriptions.has(key)) return;

  this.subscriptions.delete(key);
  this.listeners.delete(key);

  this.sendUnsubscribe(symbol, timeframe);
}


private handleMessage = (event: MessageEvent) => {
  const data: WsCandleMessage = JSON.parse(event.data);

  const key = this.getStreamKey(data.symbol, data.timeframe);
  const listener = this.listeners.get(key);

  if (listener) {
    listener(data.candle);
  }
};

private isReady(): boolean {
  return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
}

private getStreamKey(symbol: string, timeframe: string): StreamKey {
  return `${symbol}_${timeframe}`;
}

private sendSubscribe(symbol: string, timeframe: string) {
  if (!this.isReady()) return; // 👈 guard added
  this.ws?.send(
    JSON.stringify({ action: "SUBSCRIBE", symbol, timeframe })
  );
}

private sendUnsubscribe(symbol: string, timeframe: string) {
  if (!this.isReady()) return; // 👈 guard added
  this.ws?.send(
    JSON.stringify({
      action: "UNSUBSCRIBE",
      symbol,
      timeframe
    })
  );
}

  onMessage(callback: (data: any) => void) {
    this.onMessageCallback = callback;
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export const wsService = new WebSocketService(
  import.meta.env.VITE_WS_URL || 'ws://localhost:3000/ws'
);

export default api;