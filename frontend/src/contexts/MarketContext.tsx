import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Candle, SystemInfo, MarketContextType } from '@/types';
import { marketAPI, wsService } from '@/services/api';


const MarketContext = createContext<MarketContextType | undefined>(undefined);


export const useMarket = (): MarketContextType => {
  const context = useContext(MarketContext);
  if (!context) {
    throw new Error('useMarket must be used within MarketProvider');
  }
  return context;
};

interface MarketProviderProps {
  children: ReactNode;
}

export const MarketProvider: React.FC<MarketProviderProps> = ({ children }) => {
  const [selectedSymbol, setSelectedSymbol] = useState<string>('BTCUSDT');
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>('1m');
  const [realtimeCandles, setRealtimeCandles] = useState<Candle[]>([]);
  // const [candles, setCandles] = useState<Candle[]>([]);
  // const [loading, setLoading] = useState<boolean>(false);
  // const [error, setError] = useState<string | null>(null);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);

  const {
    data: CandlesData,
    isLoading: loading,
    error: quryError,
    refetch
  } = useQuery({
    queryKey: ['candles', selectedSymbol, selectedTimeframe],
    queryFn: () => marketAPI.getCandles({
      symbol: selectedSymbol,
      timeframe: selectedTimeframe,
      limit: 100,
    })
  });

  const fetchedCandles = CandlesData?.data?.data ?? [];
  const error = quryError ? quryError.message : null;


  // WebSocket connection for real-time market data
  // ✅ NEW — uses correct API
  useEffect(() => {
    // subscribe handles connecting + message routing automatically
    wsService.subscribe(selectedSymbol, selectedTimeframe, (candle) => {
      setRealtimeCandles(prev => [candle, ...prev.slice(0, 99)]);
    });

    // cleanup: unsubscribe when symbol/timeframe changes or component unmounts
    return () => {
      wsService.unsubscribe(selectedSymbol, selectedTimeframe);
    };
  }, [selectedSymbol, selectedTimeframe]);

  // Fetch candles when symbol or timeframe changes
  // useEffect(() => {
  //   fetchCandles(selectedSymbol, selectedTimeframe);
  // }, [selectedSymbol, selectedTimeframe]);

  // Fetch system info on mount
  useEffect(() => {
    fetchSystemInfo();
  }, []);

  // Fetch candles when symbol or timeframe changes


  const updateMarket = async (
    symbol: string,
    timeframe: string
  ) => {
    setSelectedSymbol(symbol);
    setSelectedTimeframe(timeframe);
    setRealtimeCandles([]);
    // await fetchCandles(symbol, timeframe);
  };

  const fetchSystemInfo = async (): Promise<void> => {
    try {
      const response = await marketAPI.getSystemInfo();
      setSystemInfo(response.data);
    } catch (err: any) {
      console.error('Failed to fetch system info:', err);
    }
  };

  const candles = realtimeCandles.length > 0 ? [realtimeCandles[0], ...fetchedCandles].slice(0, 100) : fetchedCandles;
  // const fetchCandles = async (symbol: string, timeframe: string, limit: number = 100): Promise<void> => {
  //   setLoading(true);
  //   setError(null);

  //   try {
  //     const response = await marketAPI.getCandles({
  //       symbol,
  //       timeframe,
  //       limit
  //     });
  //     setCandles(response.data.data || []);
  //   } catch (err: any) {
  //     setError(err.message || 'Failed to fetch candles');
  //     console.error('Failed to fetch candles:', err);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const refreshData = (): void => {
    refetch();
  };

  const value: MarketContextType = {
    selectedSymbol,
    setSelectedSymbol,
    selectedTimeframe,
    setSelectedTimeframe,
    candles,
    loading,
    error,
    systemInfo,
    refreshData,
    // fetchCandles,
    updateMarket,
  };

  return (
    <MarketContext.Provider value={value}>
      {children}
    </MarketContext.Provider>
  );
};