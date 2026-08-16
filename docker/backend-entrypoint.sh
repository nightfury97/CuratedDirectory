#!/usr/bin/env bash
set -euo pipefail

echo "▸ Generating Prisma client..."
npx prisma generate

echo "▸ Syncing database schema..."
npx prisma db push --skip-generate

echo "▸ Starting API server on port ${PORT:-4003}..."
exec npx tsx server/index.ts
