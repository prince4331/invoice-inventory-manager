# VPS Deployment Guide (Ubuntu)

This guide explains how to deploy the Invoice Generator on a standard Ubuntu VPS without Docker.

## 1. System Requirements
- Ubuntu 22.04 LTS or 24.04 LTS
- 1GB RAM minimum (2GB recommended)
- 10GB Disk space

## 2. Install Prerequisites

### Update System
```bash
sudo apt update && sudo apt upgrade -y
```

### Install Node.js (LTS)
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### Install PostgreSQL
```bash
sudo apt install postgresql postgresql-contrib -y
```

### Install Nginx & Certbot
```bash
sudo apt install nginx certbot python3-certbot-nginx -y
```

### Install PM2
```bash
sudo npm install -g pm2
```

## 3. Database Setup

Login to PostgreSQL:
```bash
sudo -u postgres psql
```

Create database and user:
```sql
CREATE DATABASE invoice_db;
CREATE USER invoice_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE invoice_db TO invoice_user;
ALTER DATABASE invoice_db OWNER TO invoice_user;
\q
```

## 4. Application Setup

### Clone Repository
```bash
git clone <your-repo-url> /var/www/invoice-generator
cd /var/www/invoice-generator
```

### Install Dependencies
```bash
npm install
```

### Configure Environment
```bash
cp .env.example .env
nano .env
```
Update `DATABASE_URL` with the credentials created earlier:
`DATABASE_URL="postgresql://invoice_user:secure_password@localhost:5432/invoice_db?schema=public"`

Update `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, etc.

### Initialize Database
```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

### Build Application
```bash
npm run build
```

## 5. Process Management (PM2)

Start the application:
```bash
pm2 start ecosystem.config.js
```

Setup PM2 to start on boot:
```bash
pm2 startup
# Copy and paste the command output by the above command
pm2 save
```

## 6. Nginx Configuration

Create Nginx config:
```bash
sudo nano /etc/nginx/sites-available/invoice-app
```

Add the following content (replace `yourdomain.com` with your actual domain or IP):
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    client_max_body_size 20M;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/invoice-app /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Setup SSL (Optional but Recommended)
```bash
sudo certbot --nginx -d yourdomain.com
```

## 7. Backups

Setup cron jobs for backups:
```bash
crontab -e
```

Add these lines to backup at 2 AM and 3 AM daily:
```cron
0 2 * * * cd /var/www/invoice-generator/scripts && ./backup-db.sh
0 3 * * * cd /var/www/invoice-generator/scripts && ./backup-pdfs.sh
```

Ensure scripts are executable:
```bash
chmod +x /var/www/invoice-generator/scripts/*.sh
```

## 8. Updates

To update the application:
```bash
git pull
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
pm2 restart invoice-generator
```
