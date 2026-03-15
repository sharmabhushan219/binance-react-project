// src/ws/server.ts - WebSocket Server ONLY
import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import logger from '../utils/logger.js';

export interface WebSocketMessage {
  type: string;
  symbol?: string;
  data?: any;
}

export class MarketDataServer {
  private wss: WebSocketServer;
  private clients: Set<WebSocket> = new Set();

  // In ws/server.ts constructor
constructor(server: Server) {
  console.log('Creating WebSocketServer on path /ws');
  console.log('Server instance:', typeof server);
  
  this.wss = new WebSocketServer({ server, path: '/ws' });
  
  // Add error listener to wss
  this.wss.on('error', (error) => {
    console.error('WebSocketServer error:', error);
  });
  
  this.wss.on('listening', () => {
    console.log('WebSocketServer is listening');
  });
  
  this.setupWebSocket();
  logger.info('✅ WebSocket server initialized');
}

  private setupWebSocket(): void {
    this.wss.on('connection', (ws: WebSocket) => {
      logger.info('🔌 New WebSocket client connected');
      this.clients.add(ws);

      ws.on('message', (data: Buffer) => {
        try {
          const message: WebSocketMessage = JSON.parse(data.toString());
          this.handleClientMessage(ws, message);
        } catch (error) {
          logger.error('Error parsing WebSocket message:', error);
        }
      });

      ws.on('close', () => {
        logger.info('🔌 WebSocket client disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error: Error) => {
        logger.error('WebSocket error:', error);
      });

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'CONNECTED',
        message: 'Connected to Market Data Server',
        timestamp: new Date().toISOString()
      }));
    });
  }
  

  private handleClientMessage(ws: WebSocket, message: WebSocketMessage): void {
    switch (message.type) {
      case 'subscribe':
        logger.info(`📡 Client subscribed to: ${message.symbol}`);
        ws.send(JSON.stringify({
          type: 'SUBSCRIBED',
          symbol: message.symbol,
          timestamp: new Date().toISOString()
        }));
        break;
      
      case 'unsubscribe':
        logger.info(`📡 Client unsubscribed from: ${message.symbol}`);
        break;
      
      default:
        logger.warn(`Unknown message type: ${message.type}`);
    }
  }

  // Broadcast new candle to all connected clients
  public broadcastCandle(symbol: string, candle: any): void {
    const message: WebSocketMessage = {
      type: 'NEW_CANDLE',
      symbol,
      data: candle
    };

    const jsonMessage = JSON.stringify(message);
    
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(jsonMessage);
      }
    });

    logger.debug(`📤 Broadcasted ${symbol} candle to ${this.clients.size} clients`);
  }

  // Get connected clients count
  public getClientCount(): number {
    return this.clients.size;
  }

  // Close all connections
  public close(): void {
    this.clients.forEach(client => {
      client.close();
    });
    this.wss.close();
    logger.info('🛑 WebSocket server closed');
  }
}