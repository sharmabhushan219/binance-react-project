#!/bin/bash
echo "Fixing authentication..."

# Remove default auth strategy line
sed -i "s/this\.hapiServer\.auth\.default.*jwt.*/\/\/ this.hapiServer.auth.default('jwt');/" src/server.ts

# Or set default to false
sed -i "s/\/\/ this\.hapiServer\.auth\.default.*/this.hapiServer.auth.default(false);/" src/server.ts

echo "Updated server.ts"
