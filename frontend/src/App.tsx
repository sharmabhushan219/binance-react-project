import React, { useState, useMemo } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { MarketProvider } from '@/contexts/MarketContext';
import { AuthProvider } from '@/contexts/AuthContext';
import Dashboard from '@/pages/Dashboard';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import Navbar from '@/components/Layout/Navbar';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import { Box, AppBar, Toolbar, Typography, IconButton } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import FormikPlayground from './pages/FormikPlayground';

// Simplified AppBar for public routes
const PublicAppBar: React.FC<{ mode: 'light' | 'dark'; toggleTheme: () => void }> = ({ mode, toggleTheme }) => {
  return (
    <AppBar position="fixed" sx={{ bgcolor: 'background.paper', boxShadow: 1 }}>
      <Toolbar>
        <TrendingUpIcon sx={{ mr: 2 }} />
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          Crypto Trading Dashboard
        </Typography>
        <IconButton onClick={toggleTheme} color="inherit">
          {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
        </IconButton>
      </Toolbar>
    </AppBar>
  );
};

const App: React.FC = () => {
  const [mode, setMode] = useState<'light' | 'dark'>('dark');
  
  const theme = useMemo(() => 
    createTheme({
      palette: {
        mode,
        primary: {
          main: mode === 'dark' ? '#90caf9' : '#1976d2',
        },
        secondary: {
          main: mode === 'dark' ? '#f48fb1' : '#dc004e',
        },
        background: {
          default: mode === 'dark' ? '#121212' : '#f5f5f5',
          paper: mode === 'dark' ? '#1e1e1e' : '#ffffff',
        },
      },
      typography: {
        fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
      },
      shape: {
        borderRadius: 8,
      },
    }),
    [mode]
  );

  const toggleTheme = () => {
    setMode(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <MarketProvider>
          <Router>
            <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
              {/* Conditionally render different headers based on route */}
              <Routes>
                <Route path="/login" element={<PublicAppBar mode={mode} toggleTheme={toggleTheme} />} />
                <Route path="/register" element={<PublicAppBar mode={mode} toggleTheme={toggleTheme} />} />
                {/* Only pass the props that Navbar actually accepts */}
                <Route path="*" element={<Navbar onThemeToggle={toggleTheme} />} />
               
              </Routes>
              
              <Box component="main" sx={{ flexGrow: 1, pt: { xs: 7, sm: 8 } }}>
                <Routes>
                  {/* Public routes (no auth required) */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                   {/* <Route path='/formik-playground' element={<FormikPlayground />} /> */}
                  {/* Protected routes (auth required) */}
                  <Route 
                    path="/" 
                    element={
                      <ProtectedRoute>
                        <Dashboard />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="/dashboard" 
                    element={
                      <ProtectedRoute>
                        <Dashboard />
                      </ProtectedRoute>
                    } 
                  />
                  
                  {/* Redirect unknown routes to dashboard */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Box>
            </Box>
          </Router>
        </MarketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;