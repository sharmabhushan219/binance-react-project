import React from 'react';
import LoginForm from '@/components/auth/Login';
import { Container, Box, Typography } from '@mui/material';
import { Test } from './Test';

const LoginPage: React.FC = () => {
  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          mt: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Typography component="h1" variant="h4" sx={{ mb: 3 }}>
          Trading Dashboard Login
        </Typography>
        <LoginForm />
        {/* <Test /> */}
      </Box>
    </Container>
  );
};

export default LoginPage;