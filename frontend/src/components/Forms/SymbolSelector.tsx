import React from 'react';
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  SelectChangeEvent,
} from '@mui/material';
import { useField } from 'formik';

interface SymbolSelectorProps {
  label?: string;
  name: string;
}

const SymbolSelector: React.FC<SymbolSelectorProps> = ({ 
  label = 'Symbol', 
  ...props 
}) => {
  const [field, meta, helpers] = useField(props);
  
  const symbols = [
    { value: 'BTCUSDT', label: 'Bitcoin (BTC/USDT)' },
    { value: 'ETHUSDT', label: 'Ethereum (ETH/USDT)' },
    { value: 'BNBUSDT', label: 'BNB (BNB/USDT)' },
    { value: 'SOLUSDT', label: 'Solana (SOL/USDT)' },
    { value: 'ADAUSDT', label: 'Cardano (ADA/USDT)' },
  ];

  const handleChange = (event: SelectChangeEvent): void => {
    helpers.setValue(event.target.value);
  };

  return (
    <FormControl 
      fullWidth 
      error={meta.touched && Boolean(meta.error)}
      sx={{ mb: 2 }}
    >
      <InputLabel>{label}</InputLabel>
      <Select
        {...field}
        onChange={handleChange}
        label={label}
        value={field.value || ''}
      >
        {symbols.map((symbol) => (
          <MenuItem key={symbol.value} value={symbol.value}>
            {symbol.label}
          </MenuItem>
        ))}
      </Select>
      {meta.touched && meta.error && (
        <FormHelperText>{meta.error}</FormHelperText>
      )}
    </FormControl>
  );
};

export default SymbolSelector; // Make sure this export exists