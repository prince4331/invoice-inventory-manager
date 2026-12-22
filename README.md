# Invoice & Inventory Manager

A full-stack business web app for small distributors: create invoices and delivery challans, track customer ledgers and stock, and export pixel-perfect A4 PDFs and Excel sheets.

Built with Next.js (App Router), TypeScript, PostgreSQL and Prisma. The demo company shown in the app ("Demo Trading Co.") is placeholder data.

## Features

- **Invoices:** draft, finalize and void flow. Finalized invoices are locked, and a PDF is generated and stored when an invoice is finalized.
- **Delivery challans:** create challans and link them to invoices.
- **Customer ledger:** running balance per customer, with print view and Excel export.
- **Stock management:** stock items by category, opening/received/consumed balance, low-stock alerts, Excel import and export.
- **Dashboard:** monthly cash flow chart, customer and stock insights, recent activity.
- **A4 PDF generation** with Puppeteer from dedicated print pages.
- **Auth:** email and password login with NextAuth, admin settings for company details.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS and shadcn/ui
- PostgreSQL with Prisma ORM (migrations included)
- NextAuth for authentication
- Puppeteer for PDF rendering
- PM2 and Nginx for VPS deployment

## Getting started

1. Install PostgreSQL and create a database:
   ```sql
   CREATE DATABASE invoice_generator;
   ```
2. Copy the example environment file and fill in your values:
   ```bash
   cp .env.example .env
   ```
   Generate `AUTH_SECRET` with `openssl rand -base64 48`.
3. Install dependencies, run migrations and seed the admin user:
   ```bash
   npm install
   npx prisma migrate deploy
   npm run db:seed
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env`.

## Project structure

```
src/app/(auth)        Login page
src/app/(dashboard)   Invoices, challans, customers, ledger, stock, settings
src/app/print         A4 print pages used for PDF generation
src/app/api           PDF, export and import endpoints
src/components        UI, forms and A4 templates
src/lib               Server actions, queries, validators, PDF and Excel helpers
prisma                Schema, migrations and seed script
scripts               Server setup, deploy and backup scripts
docs                  Deployment and restore guides
```

## Deployment

See [docs/DEPLOY.md](docs/DEPLOY.md) for a step-by-step Ubuntu VPS guide (PostgreSQL, PM2, Nginx, backups) and [docs/RESTORE.md](docs/RESTORE.md) for restoring backups.

## License

MIT, see [LICENSE](LICENSE).
