import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  useTheme,
  Paper,
} from '@mui/material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  AreaChart,
} from 'recharts';
import { format } from 'date-fns';
import { Candle } from '@/types';

interface CandleChartProps {
  candles: ChartCandle[];
  symbol: string;
  timeframe: string;
}

interface ChartCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const CandleChart: React.FC<CandleChartProps> = ({
  candles = [],
  symbol = 'BTCUSDT',
  timeframe = '1m'
}) => {
  const theme = useTheme();

  if (!candles.length) {
    return (
      <Card>
        <CardContent>
          <Typography variant="body1" color="text.secondary" align="center">
            No chart data available
          </Typography>
        </CardContent>
      </Card>
    );
  }

  // Format data for Recharts


  // const latestPrice = candles[candles.length - 1]?.close ?? 0;
  const firstPrice = candles[0]?.close ?? 0;
  const latestPrice = candles[candles.length - 1]?.close ?? 0; 
  const change = latestPrice - firstPrice;
  const changePercent = firstPrice ? (change / firstPrice) * 100 : 0;

  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <Box
          sx={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: theme.shape.borderRadius,
            p: 1.5,
            boxShadow: theme.shadows[3],
          }}
        >
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Time: {label}
          </Typography>
          <Typography variant="body2" sx={{ mb: 0.5 }}>
            Price: <strong>${data.close.toFixed(2)}</strong>
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="caption" color="text.secondary">
              O: ${data.open.toFixed(2)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              H: ${data.high.toFixed(2)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              L: ${data.low.toFixed(2)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              V: {data.volume.toFixed(2)}
            </Typography>
          </Box>
        </Box>
      );
    }
    return null;
  };

  return (
    <Paper elevation={3} sx={{ p: 2, height: '550px' }}>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h6">
          {symbol} - {timeframe}
        </Typography>
        <Typography
          variant="h4"
          color={change >= 0 ? 'success.main' : 'error.main'}
        >
          ${latestPrice.toFixed(2)}
          <Typography
            component="span"
            variant="body1"
            color={change >= 0 ? 'success.main' : 'error.main'}
            sx={{ ml: 1 }}
          >
            {change >= 0 ? '↗' : '↘'}
            {change.toFixed(2)} ({changePercent.toFixed(2)}%)
          </Typography>
        </Typography>
      </Box>

      <ResponsiveContainer width="100%" height="90%">
        <AreaChart data={candles}>
          <CartesianGrid strokeDasharray="3 3" stroke="#444" />
          <XAxis
            dataKey="time"
            tickFormatter={(v) => format(new Date(v * 1000), 'HH:mm')}
          />
          <YAxis
            stroke="#888"
            tick={{ fill: '#888', fontSize: 12 }}
            domain={['dataMin', 'dataMax']}
            tickFormatter={(value) => `$${value.toFixed(2)}`}
            tickMargin={10}
          />
          <Tooltip content={<CustomTooltip />} />
          <defs>
            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor={change >= 0 ? '#4caf50' : '#f44336'}
                stopOpacity={0.8}
              />
              <stop
                offset="95%"
                stopColor={change >= 0 ? '#4caf50' : '#f44336'}
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="close"
            stroke={change >= 0 ? '#4caf50' : '#f44336'}
            strokeWidth={2}
            fill="url(#colorPrice)"
            dot={{ r: 1 }}
            activeDot={{ r: 4 }}
          />
          <ReferenceLine
            y={firstPrice}
            stroke="#666"
            strokeDasharray="3 3"
          />
        </AreaChart>
      </ResponsiveContainer>
    </Paper>
  );
};

export default CandleChart;