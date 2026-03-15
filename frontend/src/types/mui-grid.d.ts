import '@mui/material/GridLegacy';

declare module '@mui/material/GridLegacy' {
  interface GridLegacyProps {
    item?: boolean;
    xs?: number | boolean | 'auto';
    sm?: number | boolean | 'auto';
    md?: number | boolean | 'auto';
    lg?: number | boolean | 'auto';
    xl?: number | boolean | 'auto';
  }
}