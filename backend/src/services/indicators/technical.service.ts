import logger from '../../utils/logger.js';

export interface CandleData {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  timestamp: Date;
}

export interface IndicatorResult {
  rsi?: number[];
  macd?: {
    macdLine: number[];
    signalLine: number[];
    histogram: number[];
  };
  sma?: number[];
  ema?: number[];
}

export class TechnicalIndicators {
  
  /**
   * Calculate Relative Strength Index (RSI)
   * @param candles Array of candle data
   * @param period RSI period (default: 14)
   */
  calculateRSI(candles: CandleData[], period: number = 14): number[] {
    try {
      if (candles.length < period + 1) {
        throw new Error(`Need at least ${period + 1} candles for RSI calculation`);
      }
      
      const closes = candles.map(c => c.close);
      const gains: number[] = [];
      const losses: number[] = [];
      
      // Calculate gains and losses
      for (let i = 1; i < closes.length; i++) {
        const change = closes[i] - closes[i - 1];
        gains.push(change > 0 ? change : 0);
        losses.push(change < 0 ? Math.abs(change) : 0);
      }
      
      // Calculate first average gain and loss
      let avgGain = gains.slice(0, period).reduce((sum, gain) => sum + gain, 0) / period;
      let avgLoss = losses.slice(0, period).reduce((sum, loss) => sum + loss, 0) / period;
      
      const rsiValues: number[] = [];
      
      // Calculate RSI
      for (let i = period; i < gains.length; i++) {
        avgGain = ((avgGain * (period - 1)) + gains[i]) / period;
        avgLoss = ((avgLoss * (period - 1)) + losses[i]) / period;
        
        if (avgLoss === 0) {
          rsiValues.push(100);
        } else {
          const rs = avgGain / avgLoss;
          const rsi = 100 - (100 / (1 + rs));
          rsiValues.push(rsi);
        }
      }
      
      return rsiValues;
    } catch (error: any) {
      logger.error('Error calculating RSI:', error);
      throw error;
    }
  }
  
  /**
   * Calculate Simple Moving Average (SMA)
   * @param candles Array of candle data
   * @param period SMA period
   */
  calculateSMA(candles: CandleData[], period: number): number[] {
    try {
      if (candles.length < period) {
        throw new Error(`Need at least ${period} candles for SMA calculation`);
      }
      
      const closes = candles.map(c => c.close);
      const smaValues: number[] = [];
      
      for (let i = period - 1; i < closes.length; i++) {
        const sum = closes.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
        smaValues.push(sum / period);
      }
      
      return smaValues;
    } catch (error: any) {
      logger.error('Error calculating SMA:', error);
      throw error;
    }
  }
  
  /**
   * Calculate Exponential Moving Average (EMA)
   * @param candles Array of candle data
   * @param period EMA period
   */
  calculateEMA(candles: CandleData[], period: number): number[] {
    try {
      if (candles.length < period) {
        throw new Error(`Need at least ${period} candles for EMA calculation`);
      }
      
      const closes = candles.map(c => c.close);
      const emaValues: number[] = [];
      const multiplier = 2 / (period + 1);
      
      // Start with SMA as first EMA
      const sma = this.calculateSMA(candles.slice(0, period), period)[0];
      emaValues.push(sma);
      
      // Calculate subsequent EMAs
      for (let i = period; i < closes.length; i++) {
        const ema = (closes[i] - emaValues[i - period]) * multiplier + emaValues[i - period];
        emaValues.push(ema);
      }
      
      return emaValues;
    } catch (error: any) {
      logger.error('Error calculating EMA:', error);
      throw error;
    }
  }
  
  /**
   * Calculate Moving Average Convergence Divergence (MACD)
   * @param candles Array of candle data
   * @param fastPeriod Fast EMA period (default: 12)
   * @param slowPeriod Slow EMA period (default: 26)
   * @param signalPeriod Signal line period (default: 9)
   */
  calculateMACD(
    candles: CandleData[], 
    fastPeriod: number = 12, 
    slowPeriod: number = 26, 
    signalPeriod: number = 9
  ): { macdLine: number[], signalLine: number[], histogram: number[] } {
    try {
      if (candles.length < slowPeriod + signalPeriod) {
        throw new Error(`Need at least ${slowPeriod + signalPeriod} candles for MACD calculation`);
      }
      
      const closes = candles.map(c => c.close);
      
      // Calculate fast and slow EMAs
      const fastEMA = this.calculateEMA(candles, fastPeriod);
      const slowEMA = this.calculateEMA(candles, slowPeriod);
      
      // Calculate MACD line (fast EMA - slow EMA)
      const macdLine: number[] = [];
      const minLength = Math.min(fastEMA.length, slowEMA.length);
      
      for (let i = 0; i < minLength; i++) {
        macdLine.push(fastEMA[i] - slowEMA[i]);
      }
      
      // Calculate signal line (EMA of MACD line)
      // We need to create candle-like objects from MACD values for EMA calculation
      const macdCandles: CandleData[] = macdLine.map((value, index) => ({
        open: value,
        high: value,
        low: value,
        close: value,
        volume: 0,
        timestamp: candles[candles.length - macdLine.length + index].timestamp
      }));
      
      const signalLine = this.calculateEMA(macdCandles, signalPeriod);
      
      // Calculate histogram (MACD line - signal line)
      const histogram: number[] = [];
      const offset = macdLine.length - signalLine.length;
      
      for (let i = 0; i < signalLine.length; i++) {
        histogram.push(macdLine[i + offset] - signalLine[i]);
      }
      
      return {
        macdLine: macdLine.slice(offset),
        signalLine,
        histogram
      };
    } catch (error: any) {
      logger.error('Error calculating MACD:', error);
      throw error;
    }
  }
  
  /**
   * Calculate all indicators for given candles
   */
  calculateAll(
    candles: CandleData[], 
    options: {
      rsiPeriod?: number;
      smaPeriod?: number;
      emaPeriod?: number;
      macdFast?: number;
      macdSlow?: number;
      macdSignal?: number;
    } = {}
  ): IndicatorResult {
    const result: IndicatorResult = {};
    
    try {
      if (options.rsiPeriod) {
        result.rsi = this.calculateRSI(candles, options.rsiPeriod);
      }
      
      if (options.smaPeriod) {
        result.sma = this.calculateSMA(candles, options.smaPeriod);
      }
      
      if (options.emaPeriod) {
        result.ema = this.calculateEMA(candles, options.emaPeriod);
      }
      
      if (options.macdFast && options.macdSlow && options.macdSignal) {
        result.macd = this.calculateMACD(
          candles, 
          options.macdFast, 
          options.macdSlow, 
          options.macdSignal
        );
      } else if (options.macdFast || options.macdSlow || options.macdSignal) {
        result.macd = this.calculateMACD(candles);
      }
      
      return result;
    } catch (error: any) {
      logger.error('Error calculating indicators:', error);
      throw error;
    }
  }
}

export default TechnicalIndicators;