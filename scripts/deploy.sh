#!/bin/bash
# =============================================================================
# Invoice Generator — Deploy Script
# =============================================================================
# Run on the VPS to deploy/update the application.
# Assumes the repo is already cloned to /opt/invoice-generator
# =============================================================================
set -euo pipefail

APP_DIR="/opt/invoice-generator"
APP_NAME="invoice-generator"

echo "=== Deploying Invoice Generator ==="

cd "$APP_DIR"

# Pull latest code
echo "[1/5] Pulling latest code..."
git pull origin main

# Install dependencies (including devDeps for build)
echo "[2/5] Installing dependencies..."
npm ci

# Generate Prisma client
echo "[3/5] Generating Prisma client..."
npx prisma generate

# Run database migrations
echo "[4/5] Running database migrations..."
npx prisma migrate deploy

# Build the application
echo "[5/5] Building application..."
npm run build

# Restart PM2
echo "Restarting PM2..."
pm2 restart "$APP_NAME"

echo ""
echo "=== Deployment Complete ==="
echo "App is running on http://$(hostname -I | awk '{print $1}'):3000"
echo ""
