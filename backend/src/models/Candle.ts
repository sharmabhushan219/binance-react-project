import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from './sequelize.js';
import logger from '../utils/logger.js';

export interface CandleAttributes {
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

export type CandleCreationAttributes = Optional<CandleAttributes, 'id'>;

export class Candle extends Model<CandleAttributes, CandleCreationAttributes> implements CandleAttributes {
  declare id: number;
  declare symbol: string;
  declare timeframe: string;
  declare open: number;
  declare high: number;
  declare low: number;
  declare close: number;
  declare volume: number;
  declare timestamp: Date;
  declare created_at: Date;
  declare updated_at: Date;
}

Candle.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    symbol: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    timeframe: {
      type: DataTypes.STRING(5),
      allowNull: false,
    },
    open: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false,
    },
    high: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false,
    },
    low: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false,
    },
    close: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false,
    },
    volume: {
      type: DataTypes.DECIMAL(30, 8),
      allowNull: false,
    },
    timestamp: {
      type: DataTypes.DATE,
      allowNull: false,
      unique: 'symbol_timeframe_timestamp',
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'candles',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['symbol', 'timeframe', 'timestamp'],
        name: 'symbol_timeframe_timestamp_unique'
      },
      {
        fields: ['symbol', 'timeframe'],
        name: 'symbol_timeframe_index'
      },
      {
        fields: ['timestamp'],
        name: 'timestamp_index'
      }
    ]
  }
);

// Sync model - Safe by default
export const syncCandleModel = async (force: boolean = false) => {
  try {
    // 🚨 Safety check
    if (force) {
      const candleCount = await Candle.count().catch(() => 0);
      logger.warn(`🚨 FORCE SYNC Candle table! ${candleCount} candles will be deleted!`);
      
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Force sync not allowed in production');
      }
    }
    
    // Use alter mode by default - safely adds missing columns without deleting data
    const options = force ? { force: true } : { alter: true };
    await Candle.sync(options);
    
    logger.info(`✅ Candle table synchronized (${force ? 'FORCED - data lost!' : 'Altered - data preserved'})`);
  } catch (error) {
    logger.error('❌ Failed to sync Candle model:', error);
    throw error;
  }
};

export default Candle;