import { candleRoutes } from './candles.routes.js';
import { authRoutes } from './auth.routes.js';
import { protectedRoutes } from './protected.routes.js';
import { ServerRoute } from '@hapi/hapi'; // Add this import

// Combine all routes with proper typing
const routes: ServerRoute[] = [
  ...candleRoutes,
  ...authRoutes,
  ...protectedRoutes,
  // Add more route arrays here as you create them
];

export default routes;