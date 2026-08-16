#!/usr/bin/env bash
# One-command startup for the Curated Directory app.
# Kills any process on the app ports, sets up the database
# (generate + push + seed), then runs both the backend API
# (Express + Prisma on :7002) and the frontend (Vite on :5173).
#
# Usage:
#   ./start.sh            # full setup + run both servers
#   ./start.sh --no-seed  # skip re-seeding (keeps existing data)

set -e

cd "$(dirname "$0")"

BACKEND_PORT=7002
FRONTEND_PORT=5173

echo "▸ Freeing ports ${BACKEND_PORT} (backend) and ${FRONTEND_PORT} (frontend)…"
for port in "$BACKEND_PORT" "$FRONTEND_PORT"; do
  pids=$(lsof -ti tcp:"$port" 2>/dev/null || true)
  if [[ -n "$pids" ]]; then
    echo "  Killing PID(s) on port ${port}: ${pids}"
    kill -9 $pids 2>/dev/null || true
  fi
done

echo "▸ Generating Prisma client…"
npx prisma generate

echo "▸ Syncing database schema…"
npx prisma db push

if [[ "$1" != "--no-seed" ]]; then
  echo "▸ Seeding curated entries…"
  npx tsx prisma/seed.ts
fi

echo ""
echo "▸ Starting backend (http://localhost:${BACKEND_PORT}) and frontend (http://localhost:${FRONTEND_PORT})…"
echo "  Press Ctrl+C to stop both."
echo ""

npm run dev
