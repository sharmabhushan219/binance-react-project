import WebSocket from 'ws';
import { Candle as candle } from '../models/Candle.js';
import { CandleData } from '../types/candle.types.js';
// import {Candle} from '../models/Candle';

interface Candle {
    symbol: string
    timeframe: string
    open: number
    high: number
    low: number
    close: number
    volume: number
    timestamp: Date
}

const BINANCE_WS = 'wss://stream.binance.com:9443/ws';

function normalizeKline(symbol: string, interval: string, k: any): Candle {
    return {
        symbol,
        timeframe: interval,
        open: Number(k.o),
        high: Number(k.h),
        low: Number(k.l),
        close: Number(k.c),
        volume: Number(k.v),
        timestamp: new Date(k.t)
    }
};


async function saveCandle(c: CandleData) {
    try {
        await candle.create(c)
        console.log('💾 Candle saved', c.timestamp)
    } catch (err: any) {
        // Ignore duplicate inserts
        if (err.name === 'SequelizeUniqueConstraintError') return
        throw err
    }
}


export class BinanceWS {
    private ws: WebSocket | null = null;

    connect(symbol: string) {
        const stream = `${symbol.toLowerCase()}@kline_1m`;

        this.ws = new WebSocket(BINANCE_WS);

        this.ws.on('open', () => {
            console.log('✅ Binance WS connected');

            this.ws?.send(
                JSON.stringify({
                    method: 'SUBSCRIBE',
                    params: [stream],
                    id: 1
                })
            );
        });

        this.ws.on('message', async (data) => {
            const msg = JSON.parse(data.toString())

            // We only care about kline events
            if (msg.e !== 'kline') return

            const k = msg.k

            // ❗ VERY IMPORTANT: only CLOSED candles
            if (!k.x) return

            await saveCandle({
                symbol: msg.s,
                timeframe: k.i,
                timestamp: new Date(k.t),
                open: k.o,
                high: k.h,
                low: k.l,
                close: k.c,
                volume: k.v
            })


            const candle = normalizeKline(
                msg.s,     // symbol (e.g. BTCUSDT)
                k.i,       // interval (e.g. 1m)
                k
            )

            console.log('🕯️ Closed candle:', candle)
        })

        this.ws.on('close', () => {
            console.log('⚠️ Binance WS disconnected. Reconnecting...');
            setTimeout(() => this.connect(symbol), 3000);
        });

        this.ws.on('error', (err) => {
            console.error('❌ WS error:', err.message);
        });
    }
}
