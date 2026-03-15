// services/market/aggregation.service.ts
export class AggregationService {
  async aggregateCandles(
    sourceInterval: string,
    targetInterval: string,
    symbol: string
  ) {
    // Convert 1m candles → 5m, 15m, 1h, etc.
    // Store in separate tables
  }
}