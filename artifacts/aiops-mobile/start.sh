#!/bin/bash
set -e

# Write Supabase public vars to .env.local so Expo Metro picks them up at bundle time
cat > .env.local <<EOF
EXPO_PUBLIC_SUPABASE_URL=${SUPABASE_URL}
EXPO_PUBLIC_SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
EXPO_PUBLIC_DOMAIN=${REPLIT_DEV_DOMAIN}
EXPO_PUBLIC_REPL_ID=${REPL_ID}
EOF

echo "✓ .env.local written (SUPABASE_URL length: ${#SUPABASE_URL})"

exec env \
  EXPO_PACKAGER_PROXY_URL="https://${REPLIT_EXPO_DEV_DOMAIN}" \
  REACT_NATIVE_PACKAGER_HOSTNAME="${REPLIT_DEV_DOMAIN}" \
  pnpm exec expo start --localhost --port "${PORT}"
