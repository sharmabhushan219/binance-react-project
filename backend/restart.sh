#!/bin/bash
echo "=== Clean Restart ==="

# Kill anything on ports 3000 and 3001
echo "1. Killing processes on ports 3000 and 3001..."
sudo fuser -k 3000/tcp 3001/tcp 2>/dev/null || true
sudo kill -9 $(sudo lsof -t -i:3000 -i:3001) 2>/dev/null || true

# Kill Node processes
echo "2. Killing Node processes..."
pkill -f "node.*dist\|npm.*start\|tsx.*src" 2>/dev/null || true

# Wait
sleep 2

# Clean
echo "3. Cleaning build..."
rm -rf dist

# Build
echo "4. Building..."
npm run build

# Start
echo "5. Starting server on port 3000..."
npm start
