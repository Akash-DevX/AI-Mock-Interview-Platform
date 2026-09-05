#!/usr/bin/env bash
set -e
echo "Set DATABASE_URL in .env first."
npx prisma migrate deploy
npx prisma generate
echo "Database is ready."
