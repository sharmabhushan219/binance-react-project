import WebSocket from 'ws';
import Candle from '../../models/Candle.js';
import config from '../../config/index.js';
import logger from '../../utils/logger.js';
import { MarketDataServer } from '../../ws/server.js';


export interface KlineData {
  t: number; // Kline start time
  T: number; // Kline close time
  s: string; // Symbol
  i: string; // Interval
  o: string; // Open price
  c: string; // Close price
  h: string; // High price
  l: string; // Low price
  v: string; // Volume
  x: boolean; // Is this kline closed?
}

export interface WebSocketMessage {
  e: string; // Event type
  E: number; // Event time
  s: string; // Symbol
  k: KlineData; // Kline data
}

export class BinanceService {
  private connections: Map<string, WebSocket> = new Map();
  private reconnectAttempts: Map<string, number> = new Map();
  private readonly maxReconnectAttempts = 5;
  private readonly reconnectDelay = 3000;

  private marketDataServer: MarketDataServer | null = null;

// Add this method to set the WebSocket server
public setMarketDataServer(server: MarketDataServer): void {
  this.marketDataServer = server;
}

  constructor() {
    logger.info('BinanceService initialized');
  }

  async subscribe(symbol: string, interval: string): Promise<void> {
    const streamId = `${symbol}_${interval}`;
    
    if (this.connections.has(streamId)) {
      logger.warn(`Already subscribed to ${symbol}@${interval}`);
      return;
    }

    await this.connectToStream(symbol, interval);
  }

  async subscribeMultiple(symbols: string[], intervals: string[]): Promise<void> {
    for (const symbol of symbols) {
      for (const interval of intervals) {
        await this.subscribe(symbol, interval);
      }
    }
  }

  private async connectToStream(symbol: string, interval: string): Promise<void> {
    const streamId = `${symbol}_${interval}`;
    const stream = `${symbol.toLowerCase()}@kline_${interval}`;
    const url = `${config.binance.wsUrl}/${stream}`;

    logger.info(`Connecting to Binance WebSocket: ${stream}`);

    const ws = new WebSocket(url);

    ws.on('open', () => {
      logger.info(`✅ WebSocket connected for ${symbol}@${interval}`);
      this.connections.set(streamId, ws);
      this.reconnectAttempts.set(streamId, 0);
    });

    ws.on('message', async (data: Buffer) => {
      await this.handleMessage(data, symbol, interval);
    });

    ws.on('close', () => {
      logger.warn(`⚠️ WebSocket disconnected for ${symbol}@${interval}`);
      this.connections.delete(streamId);
      this.handleReconnection(symbol, interval);
    });

    ws.on('error', (error: Error) => {
      logger.error(`❌ WebSocket error for ${symbol}@${interval}:`, error.message);
    });
  }

 // Modify the handleMessage method to broadcast candles
private async handleMessage(data: Buffer, symbol: string, interval: string): Promise<void> {
  try {
    const message: WebSocketMessage = JSON.parse(data.toString());
    
    if (message.e !== 'kline') return;
    
    const kline = message.k;
    
    // Only process closed candles
    if (!kline.x) return;

    const candle = {
      symbol: kline.s,
      timeframe: kline.i,
      timestamp: new Date(kline.T),
      open: parseFloat(kline.o),
      high: parseFloat(kline.h),
      low: parseFloat(kline.l),
      close: parseFloat(kline.c),
      volume: parseFloat(kline.v)
    };

    // Save to database
    await this.saveCandle(candle);

    // Broadcast via WebSocket if server is available
    if (this.marketDataServer) {
      this.marketDataServer.broadcastCandle(kline.s, candle);
    }

    logger.debug(`💾 Saved ${kline.s} ${kline.i} candle at ${new Date(kline.T).toISOString()}`);
  } catch (error: any) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return;
    }
    logger.error(`Error processing candle for ${symbol}@${interval}:`, error);
  }
}

  private async saveCandle(candleData: {
    symbol: string;
    timeframe: string;
    timestamp: Date;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }): Promise<void> {
    try {
      await Candle.create(candleData);
    } catch (error: any) {
      if (error.name === 'SequelizeUniqueConstraintError') {
        return;
      }
      throw error;
    }
  }

  private handleReconnection(symbol: string, interval: string): void {
    const streamId = `${symbol}_${interval}`;
    const attempts = this.reconnectAttempts.get(streamId) || 0;

    if (attempts >= this.maxReconnectAttempts) {
      logger.error(`Max reconnection attempts reached for ${symbol}@${interval}`);
      return;
    }

    const delay = this.reconnectDelay * Math.pow(2, attempts); // Exponential backoff
    logger.info(`Reconnecting to ${symbol}@${interval} in ${delay}ms (attempt ${attempts + 1})`);

    setTimeout(() => {
      this.reconnectAttempts.set(streamId, attempts + 1);
      this.connectToStream(symbol, interval);
    }, delay);
  }

  disconnect(symbol: string, interval: string): void {
    const streamId = `${symbol}_${interval}`;
    const ws = this.connections.get(streamId);

    if (ws) {
      ws.close();
      this.connections.delete(streamId);
      this.reconnectAttempts.delete(streamId);
      logger.info(`Disconnected from ${symbol}@${interval}`);
    }
  }

  disconnectAll(): void {
    for (const [streamId, ws] of this.connections) {
      ws.close();
    }
    this.connections.clear();
    this.reconnectAttempts.clear();
    logger.info('Disconnected from all streams');
  }

  getConnectedStreams(): string[] {
    return Array.from(this.connections.keys());
  }
}

export default BinanceService;