-- CreateEnum
CREATE TYPE "LedgerEntryType" AS ENUM ('DEBIT', 'CREDIT');

-- CreateEnum
CREATE TYPE "LedgerSourceType" AS ENUM ('INVOICE', 'PAYMENT', 'MANUAL', 'ADJUSTMENT');

-- CreateTable
CREATE TABLE "Ledger" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "currentBalance" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerEntry" (
    "id" TEXT NOT NULL,
    "ledgerId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "type" "LedgerEntryType" NOT NULL,
    "sourceType" "LedgerSourceType" NOT NULL,
    "sourceId" TEXT,
    "referenceNo" TEXT,
    "description" TEXT NOT NULL,
    "debitAmount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "creditAmount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "runningBalance" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Ledger_customerId_key" ON "Ledger"("customerId");

-- CreateIndex
CREATE INDEX "Ledger_currentBalance_idx" ON "Ledger"("currentBalance");

-- CreateIndex
CREATE INDEX "Ledger_updatedAt_idx" ON "Ledger"("updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerEntry_sourceType_sourceId_key" ON "LedgerEntry"("sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "LedgerEntry_ledgerId_date_createdAt_idx" ON "LedgerEntry"("ledgerId", "date", "createdAt");

-- CreateIndex
CREATE INDEX "LedgerEntry_ledgerId_type_idx" ON "LedgerEntry"("ledgerId", "type");

-- CreateIndex
CREATE INDEX "LedgerEntry_ledgerId_sourceType_idx" ON "LedgerEntry"("ledgerId", "sourceType");

-- CreateIndex
CREATE INDEX "LedgerEntry_sourceType_sourceId_idx" ON "LedgerEntry"("sourceType", "sourceId");

-- AddForeignKey
ALTER TABLE "Ledger" ADD CONSTRAINT "Ledger_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_ledgerId_fkey" FOREIGN KEY ("ledgerId") REFERENCES "Ledger"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill one ledger per existing customer.
INSERT INTO "Ledger" ("id", "customerId", "currentBalance", "createdAt", "updatedAt")
SELECT md5(random()::text || clock_timestamp()::text || c."id"), c."id", 0.00, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Customer" c
ON CONFLICT ("customerId") DO NOTHING;

-- Backfill finalized invoice ledger entries without duplicating existing source rows.
WITH invoice_rows AS (
    SELECT
        md5(random()::text || clock_timestamp()::text || i."id") AS "id",
        l."id" AS "ledgerId",
        i."date" AS "date",
        'DEBIT'::"LedgerEntryType" AS "type",
        'INVOICE'::"LedgerSourceType" AS "sourceType",
        i."id" AS "sourceId",
        CASE WHEN i."invoiceNumber" IS NULL THEN NULL ELSE ('Invoice #' || i."invoiceNumber"::text) END AS "referenceNo",
        'Invoice ' || COALESCE('#' || i."invoiceNumber"::text, i."id") || ' - ' || i."customerName" AS "description",
        i."totalAmount" AS "debitAmount",
        0.00::DECIMAL(12,2) AS "creditAmount",
        SUM(i."totalAmount") OVER (PARTITION BY l."id" ORDER BY i."date", COALESCE(i."finalizedAt", i."createdAt"), i."id") AS "runningBalance",
        'system' AS "createdBy",
        COALESCE(i."finalizedAt", i."createdAt") AS "createdAt",
        CURRENT_TIMESTAMP AS "updatedAt"
    FROM "Invoice" i
    INNER JOIN "Ledger" l ON l."customerId" = i."customerId"
    WHERE i."status" = 'FINALIZED' AND i."customerId" IS NOT NULL
)
INSERT INTO "LedgerEntry" ("id", "ledgerId", "date", "type", "sourceType", "sourceId", "referenceNo", "description", "debitAmount", "creditAmount", "runningBalance", "createdBy", "createdAt", "updatedAt")
SELECT "id", "ledgerId", "date", "type", "sourceType", "sourceId", "referenceNo", "description", "debitAmount", "creditAmount", "runningBalance", "createdBy", "createdAt", "updatedAt"
FROM invoice_rows
ON CONFLICT ("sourceType", "sourceId") DO NOTHING;

-- Synchronize current balances after backfill.
UPDATE "Ledger" l
SET "currentBalance" = COALESCE(latest."runningBalance", 0.00), "updatedAt" = CURRENT_TIMESTAMP
FROM (
    SELECT DISTINCT ON ("ledgerId") "ledgerId", "runningBalance"
    FROM "LedgerEntry"
    ORDER BY "ledgerId", "date" DESC, "createdAt" DESC, "id" DESC
) latest
WHERE latest."ledgerId" = l."id";
