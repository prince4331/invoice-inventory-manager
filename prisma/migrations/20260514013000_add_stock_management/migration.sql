-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('RECEIVED', 'CONSUMED', 'RETURNED', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT', 'INVOICE_DEDUCTION', 'CHALLAN_DEDUCTION', 'RESTORE');

-- CreateEnum
CREATE TYPE "StockMovementSource" AS ENUM ('MANUAL', 'INVOICE', 'CHALLAN', 'IMPORT', 'SYSTEM');

-- CreateTable
CREATE TABLE "StockSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "defaultLowStockThreshold" DECIMAL(12,2) NOT NULL DEFAULT 10.00,
    "autoDeductionEnabled" BOOLEAN NOT NULL DEFAULT true,
    "decimalPrecision" INTEGER NOT NULL DEFAULT 2,
    "defaultUnit" TEXT NOT NULL DEFAULT 'KG',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockItem" (
    "id" TEXT NOT NULL,
    "itemCode" TEXT,
    "origin" TEXT,
    "materialName" TEXT NOT NULL,
    "openingStock" DECIMAL(14,3) NOT NULL DEFAULT 0.000,
    "receivedStock" DECIMAL(14,3) NOT NULL DEFAULT 0.000,
    "consumption" DECIMAL(14,3) NOT NULL DEFAULT 0.000,
    "balance" DECIMAL(14,3) NOT NULL DEFAULT 0.000,
    "unit" TEXT NOT NULL DEFAULT 'KG',
    "rate" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    "minimumStock" DECIMAL(14,3) NOT NULL DEFAULT 10.000,
    "supplier" TEXT,
    "notes" TEXT,
    "categoryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "stockItemId" TEXT NOT NULL,
    "type" "StockMovementType" NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "source" "StockMovementSource" NOT NULL,
    "referenceId" TEXT,
    "referenceLineId" TEXT,
    "note" TEXT,
    "balanceAfter" DECIMAL(14,3) NOT NULL,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StockCategory_slug_key" ON "StockCategory"("slug");

-- CreateIndex
CREATE INDEX "StockCategory_sortOrder_idx" ON "StockCategory"("sortOrder");

-- CreateIndex
CREATE INDEX "StockItem_categoryId_materialName_idx" ON "StockItem"("categoryId", "materialName");

-- CreateIndex
CREATE INDEX "StockItem_itemCode_idx" ON "StockItem"("itemCode");

-- CreateIndex
CREATE INDEX "StockItem_balance_idx" ON "StockItem"("balance");

-- CreateIndex
CREATE INDEX "StockItem_updatedAt_idx" ON "StockItem"("updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_stockItemId_source_referenceId_referenceLineId_type_key" ON "StockMovement"("stockItemId", "source", "referenceId", "referenceLineId", "type");

-- CreateIndex
CREATE INDEX "StockMovement_stockItemId_createdAt_idx" ON "StockMovement"("stockItemId", "createdAt");

-- CreateIndex
CREATE INDEX "StockMovement_source_referenceId_idx" ON "StockMovement"("source", "referenceId");

-- CreateIndex
CREATE INDEX "StockMovement_type_idx" ON "StockMovement"("type");

-- AddForeignKey
ALTER TABLE "StockItem" ADD CONSTRAINT "StockItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "StockCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_stockItemId_fkey" FOREIGN KEY ("stockItemId") REFERENCES "StockItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed stock settings and reference categories inspired by the current workbook tabs.
INSERT INTO "StockSettings" ("id", "defaultLowStockThreshold", "autoDeductionEnabled", "decimalPrecision", "defaultUnit", "createdAt", "updatedAt")
VALUES (1, 10.00, true, 2, 'KG', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "StockCategory" ("id", "name", "slug", "sortOrder", "createdAt", "updatedAt") VALUES
(md5(random()::text || clock_timestamp()::text || 'resil'), 'Resil', 'resil', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(md5(random()::text || clock_timestamp()::text || 'fragrances'), 'Fragrances', 'fragrances', 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(md5(random()::text || clock_timestamp()::text || 'flavors'), 'Flavors', 'flavors', 30, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(md5(random()::text || clock_timestamp()::text || 'cosmetics-rm'), 'Cosmetics RM', 'cosmetics-rm', 40, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(md5(random()::text || clock_timestamp()::text || 'essential-oils-butters'), 'Essential Oils & Butters', 'essential-oils-butters', 50, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(md5(random()::text || clock_timestamp()::text || 'bakervile'), 'Bakervile', 'bakervile', 60, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;
