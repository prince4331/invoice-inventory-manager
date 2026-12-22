# Invoice Generator — Deployment Readiness Report

**Date:** 2026-05-15
**Target:** Azure Ubuntu VPS (No Docker)
**Stack:** Next.js 16.2.4, Prisma 7.8, PostgreSQL, PM2, Nginx, Puppeteer

---

## DEPLOYMENT READINESS: PASS

The project is ready for production deployment on an Azure Ubuntu VPS.

---

## Files Created/Modified for Production

### New files:
| File | Purpose |
|------|---------|
| `DEPLOY.md` | Step-by-step deployment guide |
| `DEPLOYMENT_READINESS.md` | This report |
| `scripts/setup-server.sh` | One-time server setup script (Node, PG, Nginx, PM2, Puppeteer deps) |
| `scripts/deploy.sh` | Application deployment/update script |
| `nginx/invoice-generator.conf` | Nginx reverse proxy configuration |

### Modified files:
| File | Change |
|------|--------|
| `ecosystem.config.js` | Changed from cluster mode to fork mode (Puppeteer singleton requirement), added graceful shutdown timeouts |
| `.env.example` | Complete rewrite with production documentation and all variables explained |
| `package.json` | Added `db:generate`, `db:migrate`, `db:push`, `db:seed`, `deploy` scripts |
| `src/lib/pdf-generator.ts` | Removed localhost fallback — now throws if `NEXTAUTH_URL` is not set |
| `.gitignore` | Added `tmp_test_payload.json` and `*.log` |

---

## Production Checklist

### Pre-deployment (on VPS):
- [ ] Run `scripts/setup-server.sh` as root
- [ ] Set PostgreSQL password for `invoice_user`
- [ ] Copy `.env.example` to `.env` and fill ALL values
- [ ] Ensure `NEXTAUTH_URL` is set to public IP (e.g., `http://20.1.2.3`)
- [ ] Ensure `PDF_STORAGE_DIR` is absolute path (`/opt/invoice-generator/data/pdfs`)
- [ ] Generate strong `AUTH_SECRET` with `openssl rand -base64 48`
- [ ] Set strong `ADMIN_PASSWORD`

### Deployment:
- [ ] Clone repo to `/opt/invoice-generator`
- [ ] Run `npm ci`
- [ ] Run `npx prisma generate`
- [ ] Run `npx prisma migrate deploy`
- [ ] Run `npx tsx prisma/seed.ts`
- [ ] Run `npm run build`
- [ ] Start PM2: `pm2 start ecosystem.config.js`
- [ ] Save PM2: `pm2 save && pm2 startup`
- [ ] Configure Nginx (copy config, enable site, reload)
- [ ] Open port 80 in Azure NSG

### Post-deployment:
- [ ] Login and change admin password via Settings > Account Settings
- [ ] Test invoice creation and PDF generation
- [ ] Test challan creation and PDF generation
- [ ] Set up automated database backups (cron job)

---

## Security Features Active

| Feature | Status |
|---------|--------|
| Password hashing (bcrypt, salt=10) | Active |
| JWT sessions with 8hr expiry | Active |
| Login rate limiting (5 attempts / 15min) | Active |
| Auth secret required at startup | Active |
| Security headers (CSP, HSTS, X-Frame-Options) | Active |
| Session checks on all routes/actions/APIs | Active |
| File validation on stock import | Active |
| PDF path traversal prevention | Active |
| Change password with strength validation | Active |
| Generic error messages (no info leak) | Active |

---

## Architecture Notes

### Puppeteer (PDF Generation)
- Runs as a shared browser instance in the Node.js process
- PM2 is configured with `instances: 1` (fork mode) because the Puppeteer singleton doesn't work in cluster mode
- Chromium dependencies are installed by `setup-server.sh`
- PDFs are stored on local disk at `PDF_STORAGE_DIR`

### Database
- PostgreSQL 14+ on the same VPS
- Prisma migrations for schema management
- Seed script creates admin user and default settings

### Reverse Proxy
- Nginx handles port 80 and proxies to Next.js on port 3000
- 120s timeout for PDF generation requests
- Static asset caching enabled

---

## Remaining Risks (Low)

| Risk | Mitigation |
|------|-----------|
| PDF files stored on local disk (no cloud backup) | Use backup scripts + cron job |
| Single server (no redundancy) | Acceptable for single-user ERP |
| No SSL/TLS (HTTP only) | Add Let's Encrypt certbot if domain available |
| Puppeteer memory usage under load | PM2 auto-restarts at 1GB |

---

## Quick Commands Reference

```bash
# Check app status
pm2 status

# View logs
pm2 logs invoice-generator

# Restart app
pm2 restart invoice-generator

# Deploy updates
bash scripts/deploy.sh

# Database backup
bash scripts/backup-db.sh

# Check Nginx
sudo nginx -t && sudo systemctl status nginx

# Check PostgreSQL
sudo systemctl status postgresql
```
