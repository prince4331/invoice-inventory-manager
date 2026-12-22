# Invoice Generator — Production Deployment Guide

## Azure Ubuntu VPS Deployment (No Docker)

### Prerequisites
- Azure Ubuntu 22.04/24.04 LTS VM (Standard_B2s or higher recommended)
- SSH access to the VM
- A GitHub repository with the project code

---

### Step 1: Initial Server Setup

SSH into your Azure VM and run the setup script:

```bash
# Upload or clone the repo first
git clone https://github.com/YOUR_USERNAME/invoice-generator.git /opt/invoice-generator
cd /opt/invoice-generator

# Run the server setup script (as root)
sudo bash scripts/setup-server.sh
```

This installs: Node.js 20, PostgreSQL, Nginx, PM2, and Puppeteer dependencies.

---

### Step 2: Configure the Database

```bash
# Edit the PostgreSQL password to match what you set in setup
sudo -u postgres psql -c "ALTER USER invoice_user WITH PASSWORD 'YOUR_STRONG_PASSWORD';"
```

---

### Step 3: Configure Environment Variables

```bash
cd /opt/invoice-generator
cp .env.example .env
nano .env
```

Fill in ALL values:
- `DATABASE_URL` — PostgreSQL connection string with your password
- `AUTH_SECRET` — Generate with: `openssl rand -base64 48`
- `NEXTAUTH_SECRET` — Same as AUTH_SECRET
- `NEXTAUTH_URL` — Your server's public URL (e.g., `http://20.1.2.3:3000` or `https://your-domain.com`)
- `ADMIN_PASSWORD` — A strong password for the admin account
- `PDF_STORAGE_DIR` — Use absolute path: `/opt/invoice-generator/data/pdfs`

---

### Step 4: Deploy the Application

```bash
cd /opt/invoice-generator

# Install dependencies
npm ci

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Seed the admin user
npx tsx prisma/seed.ts

# Build the application
npm run build

# Create PDF storage directory
mkdir -p data/pdfs
```

---

### Step 5: Start with PM2

```bash
cd /opt/invoice-generator

# Start the app
pm2 start ecosystem.config.js

# Save the process list
pm2 save

# Set up auto-start on reboot
pm2 startup
# Follow the command it prints (run the sudo command it gives you)
```

---

### Step 6: Configure Nginx

```bash
# Copy the Nginx config
sudo cp nginx/invoice-generator.conf /etc/nginx/sites-available/invoice-generator

# Enable the site
sudo ln -sf /etc/nginx/sites-available/invoice-generator /etc/nginx/sites-enabled/

# Remove default site
sudo rm -f /etc/nginx/sites-enabled/default

# Test and reload
sudo nginx -t
sudo systemctl reload nginx
```

---

### Step 7: Verify

```bash
# Check PM2 status
pm2 status

# Check app logs
pm2 logs invoice-generator

# Test the app
curl -I http://localhost:3000
```

Visit `http://YOUR_SERVER_IP` in your browser. Log in with the admin credentials from your `.env` file.

---

### Step 8: Change Password

After first login, go to **Settings > Account Settings > Change Password** and set a strong password.

---

## Ongoing Deployment (Updates)

```bash
# Pull latest code and rebuild
cd /opt/invoice-generator
bash scripts/deploy.sh
```

Or manually:
```bash
git pull origin main
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
pm2 restart invoice-generator
```

---

## Backup

### Database Backup
```bash
bash scripts/backup-db.sh
```

### PDF Backup
```bash
bash scripts/backup-pdfs.sh
```

Set up a cron job for automatic backups:
```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /opt/invoice-generator/scripts/backup-db.sh >> /var/log/invoice-backup.log 2>&1
0 3 * * * /opt/invoice-generator/scripts/backup-pdfs.sh >> /var/log/invoice-backup.log 2>&1
```

---

## Troubleshooting

### PDF Generation Fails
- Check that `NEXTAUTH_URL` is set correctly in `.env`
- Check that Chromium dependencies are installed: `which chromium-browser`
- Check PM2 logs: `pm2 logs invoice-generator`

### App Won't Start
- Check `.env` file has all required variables
- Check database is running: `systemctl status postgresql`
- Check PM2 logs: `pm2 logs invoice-generator`

### Can't Connect from Browser
- Check Nginx is running: `systemctl status nginx`
- Check Azure NSG allows port 80
- Check firewall: `sudo ufw status`

### Database Connection Issues
- Verify PostgreSQL is running: `systemctl status postgresql`
- Test connection: `psql -h localhost -U invoice_user -d invoice_db`
- Check `DATABASE_URL` in `.env`
