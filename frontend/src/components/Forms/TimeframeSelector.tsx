import React from 'react';
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  Box,
  Chip,
  SelectChangeEvent,
} from '@mui/material';
import { useField } from 'formik';
import AccessTimeIcon from '@mui/icons-material/AccessTime';

interface TimeframeSelectorProps {
  label?: string;
  name: string;
}

const TimeframeSelector: React.FC<TimeframeSelectorProps> = ({ 
  label = 'Timeframe', 
  ...props 
}) => {
  const [field, meta, helpers] = useField(props);
  
  const timeframes = [
    { value: '1m', label: '1 Minute', color: 'primary' as const },
    { value: '5m', label: '5 Minutes', color: 'secondary' as const },
    { value: '15m', label: '15 Minutes', color: 'success' as const },
    { value: '1h', label: '1 Hour', color: 'warning' as const },
    { value: '4h', label: '4 Hours', color: 'info' as const },
    { value: '1d', label: '1 Day', color: 'error' as const },
  ];

  const handleChange = (event: SelectChangeEvent): void => {
    helpers.setValue(event.target.value);
  };

  const selectedTf = timeframes.find(tf => tf.value === field.value);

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
        renderValue={(selected: string) => {
          const selectedTf = timeframes.find(tf => tf.value === selected);
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AccessTimeIcon fontSize="small" />
              <Chip 
                label={selectedTf?.label || selected}
                size="small"
                color={selectedTf?.color || 'default'}
              />
            </Box>
          );
        }}
      >
        {timeframes.map((tf) => (
          <MenuItem key={tf.value} value={tf.value}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AccessTimeIcon fontSize="small" />
              <Chip 
                label={tf.label}
                size="small"
                color={tf.color}
                sx={{ width: '80px' }}
              />
            </Box>
          </MenuItem>
        ))}
      </Select>
      {meta.touched && meta.error && (
        <FormHelperText>{meta.error}</FormHelperText>
      )}
    </FormControl>
  );
};

export default TimeframeSelector;