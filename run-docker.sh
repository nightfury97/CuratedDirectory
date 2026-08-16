#!/usr/bin/env bash
# Rebuild and redeploy the Docker stack after a code change.
#
# Usage:
#   ./update.sh          # pull latest code, rebuild, redeploy
#   ./update.sh --seed   # same, then reseed the database (wipes existing entries)
#   ./update.sh --local  # skip "git pull", just rebuild+redeploy local changes

set -euo pipefail
cd "$(dirname "$0")"

if [[ ! -f .env.docker ]]; then
  echo "Missing .env.docker — copy .env.docker.example to .env.docker and fill in real secrets first." >&2
  exit 1
fi

COMPOSE="docker compose --env-file .env.docker"

if [[ "${1:-}" != "--local" ]]; then
  echo "▸ Pulling latest code..."
  git pull --ff-only
fi

echo "▸ Rebuilding images..."
$COMPOSE build

echo "▸ Restarting services..."
$COMPOSE up -d --remove-orphans

if [[ "${1:-}" == "--seed" ]]; then
  echo "▸ Seeding database (this wipes existing entries)..."
  $COMPOSE exec -T backend npm run db:seed
fi

echo ""
echo "▸ Done."
echo "  Backend:  http://localhost:4003"
echo "  Frontend: http://localhost:3003"
echo "  Public:   https://baga.vn"
