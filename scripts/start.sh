#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

docker info >/dev/null 2>&1 || docker desktop start

(cd backend && npx --yes supabase start)

if ! (cd backend && npx --yes supabase migration up --local); then
  echo "Couldn't apply the migrations. Resetting the local database to the seed data..."
  (cd backend && npx --yes supabase db reset)
fi

trap 'kill 0' EXIT
(cd backend && npm run dev) &
(cd frontend && npm run dev) &
wait
