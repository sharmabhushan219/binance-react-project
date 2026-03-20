export interface Candle {
  id: number;
  symbol: string;
  timeframe: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  timestamp: Date;
  created_at?: Date;
  updated_at?: Date;
}

export interface CandleData {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  timestamp: Date;
}

export interface SystemInfo {
  message: string;
  endpoints: {
    candles: string;
    health: string;
  };
  timestamp: string;
}

export interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  database: string;
  environment: string;
}

export interface ChartDataPoint {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  count?: number;
  error?: string;
  message?: string;
}

export interface MarketContextType {
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  selectedTimeframe: string;
  setSelectedTimeframe: (timeframe: string) => void;
  candles: Candle[];
  loading: boolean;
  error: string | null;
  systemInfo: SystemInfo | null;
  refreshData: () => void;
  // fetchCandles: (symbol: string, timeframe: string, limit?: number) => Promise<void>;
  updateMarket: (symbol: string, timeframe: string) => Promise<void>;
}

export interface SymbolOption {
  value: string;
  label: string;
}

export interface TimeframeOption {
  value: string;
  label: string;
  color: 'primary' | 'secondary' | 'success' | 'warning' | 'info' | 'error';
}

export interface WebSocketMessage {
  type: string;
  symbol: string;
  data: Candle;
  timestamp: string;
}

export interface ChartDataPoint {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}