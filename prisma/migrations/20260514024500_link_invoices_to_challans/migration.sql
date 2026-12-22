-- Link invoices to challans so stock is deducted by challan delivery, not again by the linked invoice.
ALTER TABLE "Invoice" ADD COLUMN "challanId" TEXT;

CREATE UNIQUE INDEX "Invoice_challanId_key" ON "Invoice"("challanId");
CREATE INDEX "Invoice_challanId_idx" ON "Invoice"("challanId");

ALTER TABLE "Invoice"
ADD CONSTRAINT "Invoice_challanId_fkey"
FOREIGN KEY ("challanId") REFERENCES "Challan"("id")
ON DELETE SET NULL ON UPDATE CASCADE;