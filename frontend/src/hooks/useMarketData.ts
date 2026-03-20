import { useMemo } from "react";
import { useMarket } from "../contexts/MarketContext";
import { UTCTimestamp } from "lightweight-charts";

export const useMarketData = () => {
    const {
        candles,
        selectedSymbol,
        selectedTimeframe,
        loading,
        error,
    } = useMarket();

    // ─────────────────────────────────────────────
    // Chart data (UI-ready)
    // ─────────────────────────────────────────────

    const chartCandles: any = useMemo(() => {
        if (!candles || candles.length === 0) {
            return [];
        };
        console.log('Mapping candles for chart:', candles);
        return candles.map(candle => ({
            time: (new Date(candle.timestamp).getTime() / 1000) as UTCTimestamp,
            open: Number(candle.open),
            high: Number(candle.high),
            low: Number(candle.low),
            close: Number(candle.close),
            volume: Number(candle.volume),
        })).reverse();
    }, [candles]);

    const stats = useMemo(() => {
        if (!candles.length) {
            return {
                firstPrice: null,
                lastPrice: null,
                high: null,
                low: null,
                volume: null,
                priceChange: null,
                priceChangePercent: null,
            };
        }

        const closes = candles.map((c: any) => Number(c.close));
        const volumes = candles.map(c => Number(c.volume));

        const lastPrice = closes[0];
        const firstPrice = closes[closes.length - 1];

        const high = Math.max(...candles.map(c => Number(c.high)));
        const low = Math.min(...candles.map(c => Number(c.low)));
        const volume = volumes.reduce((a, b) => a + b, 0);
        // Calculate stats using useMemo for performance

        const priceChange: number = lastPrice != null
            ? lastPrice - firstPrice
            : 0;

        const priceChangePercent: number = (priceChange / firstPrice) * 100;
        return {
            firstPrice,
            lastPrice,
            high,
            low,
            volume,
            priceChange,
            priceChangePercent,
        };
    }, [candles]);
    return {
        symbol: selectedSymbol,
        timeframe: selectedTimeframe,
        chartCandles,
        stats,
        loading,
    };
};

