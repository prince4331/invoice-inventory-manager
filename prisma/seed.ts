import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set in your environment.");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "";

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set for seeding.");
}

async function main() {
  console.log("Starting seed...");

  // 1. Hash admin password (from env if provided, otherwise fallback)
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);

  // 2. Seed default Admin User
  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { passwordHash }, // Always update hash so re-seeding fixes password issues
    create: {
      email: ADMIN_EMAIL,
      passwordHash,
      name: "Admin",
    },
  });
  console.log(`Upserted admin user: ${admin.email}`);

  // 3. Seed default Company Settings
  const settings = await prisma.companySettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      companyName: "DEMO TRADING CO.",
      companySubtitle:
        "Wholesale Supplies and Distribution",
      address: "123 Example Street, Dhaka",
      invoiceNextNumber: 1,
      currency: "BDT",
      recipientSignature: "signature of Recipient",
      authorizedSignature: "Authorized Signature",
    },
  });
  console.log(`Upserted company settings for: ${settings.companyName}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
