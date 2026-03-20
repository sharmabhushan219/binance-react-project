import { useEffect, useRef } from "react";
import { createChart, IChartApi, CandlestickSeries, ISeriesApi, UTCTimestamp } from 'lightweight-charts';
import { Paper, Typography, Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';

interface CandleStickChartsProps {
    candles: {
        time: UTCTimestamp;
        open: number;
        high: number;
        low: number;
        close: number;
    }[];
    symbol: string;
    timeframe: string;
}

const CandleStickChart: React.FC<CandleStickChartsProps> = ({
    candles, symbol, timeframe
}) => {
    const theme = useTheme();
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<IChartApi | null>(null);
    const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
    useEffect(() => {
        if (!chartContainerRef.current) return;
        // TODO 1: Create the chart inside chartContainerRef.current
        // Hint: createChart(element, options)
        // options needed: width, height, layout background and text color

        const chart = createChart(chartContainerRef.current, {
            width: chartContainerRef.current.clientWidth,//div's actual width,
            height: 450,
            layout: {
                background: { color: theme.palette.background.paper },
                textColor: theme.palette.text.primary,
            },
        })

        // TODO 2: Add a candlestick series to the chart
        // Hint: chart.addSeries(CandlestickSeries)
        const candlestickSeries = chart.addSeries(CandlestickSeries, {
            upColor: '#26a69a', downColor: '#ef5350', borderVisible: false,
            wickUpColor: '#26a69a', wickDownColor: '#ef5350',
        });



        // TODO 3: Set the candle data on the series
        // Hint: series.setData(candles) 
        // ⚠️ lightweight-charts needs time as a Unix timestamp in SECONDS
        // your candles.time is already in seconds ✅

        // candlestickSeries.setData(candles);
        // TODO 4: Store chart in chartRef.current so we can access it later
        chartRef.current = chart;
        seriesRef.current = candlestickSeries;

        // TODO 5: Return a cleanup function that removes the chart
        // Hint: chart.remove()
        return () => {
            chart.remove();
        }
    }, []); // 👈 what should go in this dependency array?


    useEffect(() => {
        if (!seriesRef.current || !candles.length) return;
        seriesRef.current.setData(candles);
    }, [candles]) // 👈 what should go in this dependency array?
    return (
        <Paper elevation={3} sx={{ p: 2 }}>
            <Box sx={{ mb: 1 }}>
                <Typography variant="h6">{symbol} - {timeframe}</Typography>
            </Box>
            {/* TODO 6: attach chartContainerRef to this div */}
            <div style={{ height: '450px' }} ref={chartContainerRef} />
        </Paper>
    )
}

export default CandleStickChart;