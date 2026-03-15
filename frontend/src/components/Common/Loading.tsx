import React from 'react';
import {
  Box,
  CircularProgress,
  Typography,
  Fade,
} from '@mui/material';
import CachedIcon from '@mui/icons-material/Cached';

interface LoadingProps {
  message?: string;
  fullScreen?: boolean;
}

const Loading: React.FC<LoadingProps> = ({ 
  message = 'Loading data...', 
  fullScreen = false 
}) => {
  // Create styles based on fullScreen prop
  const containerStyle = React.useMemo(() => {
    const baseStyle = {
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
    };
    
    if (fullScreen) {
      return {
        ...baseStyle,
        minHeight: '100vh',
        bgcolor: 'background.default',
      };
    }
    
    return {
      ...baseStyle,
      py: 4,
    };
  }, [fullScreen]);

  return (
    <Fade in={true}>
      <Box sx={containerStyle}>
        <CircularProgress 
          size={60} 
          thickness={4}
          sx={{ 
            mb: 2,
            color: 'primary.main',
          }}
        />
        <Typography 
          variant="body1" 
          color="text.secondary"
          sx={{ 
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <CachedIcon sx={{ 
            animation: 'spin 2s linear infinite',
            '@keyframes spin': {
              '0%': { transform: 'rotate(0deg)' },
              '100%': { transform: 'rotate(360deg)' },
            }
          }} />
          {message}
        </Typography>
      </Box>
    </Fade>
  );
};

export default Loading;