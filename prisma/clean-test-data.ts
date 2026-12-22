import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set in your environment.");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("=== Cleaning all test data ===\n");

  // Delete in correct order (respect foreign keys)
  console.log("Deleting stock movements...");
  await prisma.stockMovement.deleteMany();

  console.log("Deleting invoice items...");
  await prisma.invoiceItem.deleteMany();

  console.log("Deleting challan items...");
  await prisma.challanItem.deleteMany();

  console.log("Deleting invoices...");
  await prisma.invoice.deleteMany();

  console.log("Deleting challans...");
  await prisma.challan.deleteMany();

  console.log("Deleting ledger entries...");
  await prisma.ledgerEntry.deleteMany();

  console.log("Deleting ledgers...");
  await prisma.ledger.deleteMany();

  console.log("Deleting stock items...");
  await prisma.stockItem.deleteMany();

  console.log("Deleting stock categories...");
  await prisma.stockCategory.deleteMany();

  console.log("Deleting customers...");
  await prisma.customer.deleteMany();

  // Reset company settings to defaults
  console.log("Resetting company settings...");
  await prisma.companySettings.upsert({
    where: { id: 1 },
    update: {
      companyName: "DEMO TRADING CO.",
      companySubtitle: "Wholesale Supplies and Distribution",
      address: "123 Example Street, Dhaka",
      invoiceNextNumber: 1,
      currency: "BDT",
      recipientSignature: "signature of Recipient",
      authorizedSignature: "Authorized Signature",
      logoUrl: null,
    },
    create: {
      id: 1,
      companyName: "DEMO TRADING CO.",
      companySubtitle: "Wholesale Supplies and Distribution",
      address: "123 Example Street, Dhaka",
      invoiceNextNumber: 1,
      currency: "BDT",
      recipientSignature: "signature of Recipient",
      authorizedSignature: "Authorized Signature",
    },
  });

  // Reset stock settings
  console.log("Resetting stock settings...");
  await prisma.stockSettings.upsert({
    where: { id: 1 },
    update: {
      defaultLowStockThreshold: 10,
      autoDeductionEnabled: true,
      decimalPrecision: 3,
      defaultUnit: "pcs",
    },
    create: {
      id: 1,
      defaultLowStockThreshold: 10,
      autoDeductionEnabled: true,
      decimalPrecision: 3,
      defaultUnit: "pcs",
    },
  });

  console.log("\n=== All test data cleaned successfully ===");
  console.log("Admin user is preserved.");
  console.log("Company and stock settings reset to defaults.");
  console.log("Invoice/challan numbers reset to 1.");
  console.log("The app is ready for your client.\n");
}

main()
  .catch((e) => {
    console.error("Error cleaning data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
