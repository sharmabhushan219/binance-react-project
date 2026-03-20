import React, { useState, useMemo } from 'react';
import {
  Container,
  Paper,
  Grid,
  Typography,
  Box,
  Card,
  CardContent,
  Divider,
  IconButton,
  Chip,
  Button,
  Avatar,
} from '@mui/material';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import RefreshIcon from '@mui/icons-material/Refresh';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import LogoutIcon from '@mui/icons-material/Logout';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import { useMarket } from '@/contexts/MarketContext';
import { useAuth } from '@/contexts/AuthContext';
import SymbolSelector from '@/components/Forms/SymbolSelector';
import TimeframeSelector from '@/components/Forms/TimeframeSelector';
// import CandleChart from '@/components/Charts/CandleChart';
import Loading from '@/components/Common/Loading';
import ErrorDisplay from '@/components/Common/ErrorDisplay';
import { Candle } from '@/types';
import { useMarketData } from '@/hooks/useMarketData';
import { ErrorBoundary } from './ErrorBoundary';
import CandleStickChart from '@/components/Charts/CandleStickCharts';

interface FormValues {
  symbol: string;
  timeframe: string;
}

const validationSchema = Yup.object({
  symbol: Yup.string().required('Symbol is required'),
  timeframe: Yup.string().required('Timeframe is required'),
});

const DashboardPage: React.FC = () => {
  const {
  symbol,
  timeframe,
  chartCandles,
  loading,
  stats
} = useMarketData();
const { refreshData, error, systemInfo, fetchCandles, updateMarket, candles } = useMarket();
  console.log('Candles:', chartCandles);

  const { user, logout } = useAuth(); // Get auth context

  const [initialValues] = useState<FormValues>({
    symbol,
    timeframe,
  });

  const handleSubmit = async (values: FormValues) => {
    console.log('Form values:', values);
    await updateMarket(values.symbol, values.timeframe);
  };

  

  if (loading && !chartCandles.length) {
    return <Loading message="Loading market data..." fullScreen />;
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      {/* Header with User Info */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        mb: 4,
        flexWrap: 'wrap',
        gap: 2
      }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Trading Dashboard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Real-time cryptocurrency market data and analysis
          </Typography>
        </Box>
        
        {/* User Info Section */}
        {user && (
          <Paper elevation={1} sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: 'primary.main' }}>
              {user.username?.charAt(0).toUpperCase() || <AccountCircleIcon />}
            </Avatar>
            <Box>
              <Typography variant="subtitle1" fontWeight="medium">
                {user.username || user.email}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {user.email} • {user.role}
              </Typography>
            </Box>
            <Button
              variant="outlined"
              size="small"
              startIcon={<LogoutIcon />}
              onClick={logout}
              sx={{ ml: 1 }}
            >
              Logout
            </Button>
          </Paper>
        )}
      </Box>

      {/* Controls */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Formik
          initialValues={initialValues}
          validationSchema={validationSchema}
          onSubmit={handleSubmit}
          enableReinitialize
        >
          {({ submitForm }) => (
            <Form>
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <SymbolSelector name="symbol" />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TimeframeSelector name="timeframe" />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Box sx={{ display: 'flex', gap: 2, height: '100%', alignItems: 'center' }}>
                    <IconButton
                      color="primary"
                      onClick={() => {
                        submitForm();
                        refreshData();
                      }}
                      sx={{
                        height: '56px',
                        width: '56px',
                        bgcolor: 'primary.main',
                        color: 'white',
                        '&:hover': {
                          bgcolor: 'primary.dark',
                        }
                      }}
                    >
                      <RefreshIcon />
                    </IconButton>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        Last Updated
                      </Typography>
                      <Typography variant="body2">
                        {new Date().toLocaleTimeString()}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>
            </Form>
          )}
        </Formik>
      </Paper>

      {/* Error Display */}
      {error && (
        <Box sx={{ mb: 4 }}>
          <ErrorDisplay message={error} onRetry={refreshData} />
        </Box>
      )}

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Current Price
              </Typography>
              <Typography variant="h4">
                ${stats?.lastPrice?.toFixed(2)}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                {stats && stats.priceChange && stats.priceChange >= 0 ? (
                  <TrendingUpIcon color="success" />
                ) : (
                  <TrendingDownIcon color="error" />
                )}
                <Typography
                  variant="body2"
                  color={stats && stats.priceChange && stats.priceChange >= 0 ? 'success.main' : 'error.main'}
                  sx={{ ml: 1 }}
                >
                  {stats && stats.priceChange && stats.priceChange >= 0 ? '+' : ''}{stats?.priceChange?.toFixed(2)}
                  ({stats?.priceChangePercent?.toFixed(2)}%)
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                24h High
              </Typography>
              <Typography variant="h5">
                ${stats?.high?.toFixed(2)}
              </Typography>
              <Chip
                label="Resistance"
                size="small"
                color="warning"
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                24h Low
              </Typography>
              <Typography variant="h5">
                ${stats?.low?.toFixed(2)}
              </Typography>
              <Chip
                label="Support"
                size="small"
                color="info"
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Total Volume
              </Typography>
              <Typography variant="h5">
                {stats?.volume?.toFixed(2)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {symbol}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Chart */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <ErrorBoundary>
            {/* <CandleChart
              candles={chartCandles}
              symbol={symbol}
              timeframe={timeframe}
            /> */}
            <CandleStickChart
              candles={chartCandles}
              symbol={symbol}
              timeframe={timeframe}
            />
          </ErrorBoundary>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper sx={{ p: 3, height: '500px', overflow: 'auto' }}>
            <Typography variant="h6" gutterBottom>
              Recent Candles
            </Typography>
            <Divider sx={{ mb: 2 }} />

            {candles.slice(0, 10).map((candle: Candle, index: number) => (
              <Card key={index} sx={{ mb: 1 }}>
                <CardContent sx={{ py: 1, px: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2">
                      {new Date(candle.timestamp).toLocaleTimeString()}
                    </Typography>
                    <Typography
                      variant="body2"
                      color={parseFloat(candle.close as any) >= parseFloat(candle.open as any) ? 'success.main' : 'error.main'}
                    >
                      ${parseFloat(candle.close as any).toFixed(2)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                    <Typography variant="caption" color="text.secondary">
                      O: ${parseFloat(candle.open as any).toFixed(2)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      H: ${parseFloat(candle.high as any).toFixed(2)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      L: ${parseFloat(candle.low as any).toFixed(2)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      V: {parseFloat(candle.volume as any).toFixed(2)}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Paper>
        </Grid>
      </Grid>

      {/* System Info */}
      {systemInfo && (
        <Grid container spacing={2} sx={{ mt: 4 }}>
          <Grid size={12}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle2" color="text.secondary">
                System Status: Connected | Database: Online | WebSocket: Active
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      )}
    </Container>
  );
};

export default DashboardPage;