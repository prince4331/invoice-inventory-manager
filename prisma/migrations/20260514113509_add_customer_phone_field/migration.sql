-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "phone" TEXT;

-- RenameIndex
ALTER INDEX "StockMovement_stockItemId_source_referenceId_referenceLineId_ty" RENAME TO "StockMovement_stockItemId_source_referenceId_referenceLineI_key";
