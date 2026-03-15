import React from 'react';
import RegisterForm from '@/components/auth/Register';
import { Container, Box, Typography } from '@mui/material';

const RegisterPage: React.FC = () => {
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
          Create Account
        </Typography>
        <RegisterForm />
      </Box>
    </Container>
  );
};

export default RegisterPage;