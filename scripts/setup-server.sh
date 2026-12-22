#!/bin/bash
# =============================================================================
# Invoice Generator — Azure Ubuntu VPS Setup Script
# =============================================================================
# Run this ONCE on a fresh Ubuntu 22.04/24.04 LTS VPS as root.
# It installs Node.js, PostgreSQL, Nginx, PM2, and Puppeteer dependencies.
# =============================================================================
set -euo pipefail

APP_NAME="invoice-generator"
APP_DIR="/opt/$APP_NAME"
APP_USER="invoice"
NODE_VERSION="20"  # LTS

echo "=== Invoice Generator — Server Setup ==="

# --- 1. System updates ---
echo "[1/8] Updating system packages..."
apt-get update -y && apt-get upgrade -y

# --- 2. Create application user ---
echo "[2/8] Creating application user '$APP_USER'..."
if ! id "$APP_USER" &>/dev/null; then
  useradd -m -s /bin/bash "$APP_USER"
  echo "User '$APP_USER' created."
else
  echo "User '$APP_USER' already exists."
fi

# --- 3. Install Node.js ---
echo "[3/8] Installing Node.js $NODE_VERSION..."
if ! command -v node &>/dev/null; then
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_VERSION}.x" | bash -
  apt-get install -y nodejs
  echo "Node.js $(node -v) installed."
else
  echo "Node.js $(node -v) already installed."
fi

# --- 4. Install PostgreSQL ---
echo "[4/8] Installing PostgreSQL..."
if ! command -v psql &>/dev/null; then
  apt-get install -y postgresql postgresql-contrib
  systemctl enable postgresql
  systemctl start postgresql
  echo "PostgreSQL installed and started."
else
  echo "PostgreSQL already installed."
fi

# --- 5. Install Nginx ---
echo "[5/8] Installing Nginx..."
if ! command -v nginx &>/dev/null; then
  apt-get install -y nginx
  systemctl enable nginx
  systemctl start nginx
  echo "Nginx installed and started."
else
  echo "Nginx already installed."
fi

# --- 6. Install Puppeteer system dependencies ---
echo "[6/8] Installing Puppeteer/Chromium dependencies..."
apt-get install -y \
  ca-certificates \
  fonts-liberation \
  libappindicator3-1 \
  libasound2 \
  libatk-bridge2.0-0 \
  libatk1.0-0 \
  libcups2 \
  libdbus-1-3 \
  libdrm2 \
  libgbm1 \
  libgtk-3-0 \
  libnspr4 \
  libnss3 \
  libx11-xcb1 \
  libxcomposite1 \
  libxdamage1 \
  libxrandr2 \
  xdg-utils \
  wget

# --- 7. Install PM2 globally ---
echo "[7/8] Installing PM2..."
npm install -g pm2

# --- 8. Create application directory and database ---
echo "[8/8] Setting up application directory and database..."
mkdir -p "$APP_DIR/data/pdfs"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

# Create PostgreSQL database and user
sudo -u postgres psql -c "CREATE USER invoice_user WITH PASSWORD 'CHANGE_THIS_PASSWORD';" 2>/dev/null || echo "User 'invoice_user' already exists."
sudo -u postgres psql -c "CREATE DATABASE invoice_db OWNER invoice_user;" 2>/dev/null || echo "Database 'invoice_db' already exists."
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE invoice_db TO invoice_user;" 2>/dev/null

echo ""
echo "=== Setup Complete ==="
echo ""
echo "Next steps:"
echo "  1. Clone the repo to $APP_DIR"
echo "  2. Copy .env.example to .env and fill in values"
echo "  3. Run: cd $APP_DIR && npm ci --production=false"
echo "  4. Run: npx prisma generate && npx prisma migrate deploy"
echo "  5. Run: npx tsx prisma/seed.ts"
echo "  6. Run: npm run build"
echo "  7. Run: pm2 start ecosystem.config.js"
echo "  8. Run: pm2 save && pm2 startup"
echo "  9. Configure Nginx (see docs/DEPLOY.md)"
echo ""
