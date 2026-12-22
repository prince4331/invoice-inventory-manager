import { Prisma, type LedgerEntryType, type LedgerSourceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type LedgerTx = Prisma.TransactionClient;

const ZERO = new Prisma.Decimal("0");

export type LedgerEntryInput = {
  customerId: string;
  date: Date;
  type: LedgerEntryType;
  sourceType: LedgerSourceType;
  sourceId?: string | null;
  referenceNo?: string | null;
  description: string;
  amount: string | Prisma.Decimal;
  createdBy?: string | null;
};

export type LedgerEntryUpdateInput = {
  entryId: string;
  date: Date;
  type: LedgerEntryType;
  sourceType: Exclude<LedgerSourceType, "INVOICE">;
  referenceNo?: string | null;
  description: string;
  amount: string | Prisma.Decimal;
};

export function toMoneyDecimal(value: string | Prisma.Decimal) {
  const decimal = value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value || "0");
  if (decimal.isNegative()) {
    throw new Error("Amount cannot be negative");
  }
  return new Prisma.Decimal(decimal.toFixed(2));
}

export async function ensureLedgerForCustomer(tx: LedgerTx, customerId: string) {
  return tx.ledger.upsert({
    where: { customerId },
    update: {},
    create: {
      customerId,
      currentBalance: ZERO,
    },
  });
}

export async function ensureLedgerForCustomerId(customerId: string) {
  return prisma.$transaction((tx) => ensureLedgerForCustomer(tx, customerId));
}

export async function recalculateLedgerBalances(tx: LedgerTx, ledgerId: string) {
  // Use a single raw SQL UPDATE with a window function to compute running balances.
  // This avoids N+1 individual UPDATE queries.
  const result = await tx.$executeRaw`
    UPDATE "LedgerEntry" AS le
    SET "runningBalance" = sub."running_balance"
    FROM (
      SELECT id,
        SUM("debitAmount" - "creditAmount") OVER (
          ORDER BY "date" ASC, "createdAt" ASC, "id" ASC
        ) AS "running_balance"
      FROM "LedgerEntry"
      WHERE "ledgerId" = ${ledgerId}
    ) AS sub
    WHERE le."id" = sub."id"
  `;

  // Read final balance from the last entry
  const lastEntry = await tx.ledgerEntry.findFirst({
    where: { ledgerId },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    select: { runningBalance: true },
  });

  const balance = lastEntry?.runningBalance ?? ZERO;

  await tx.ledger.update({
    where: { id: ledgerId },
    data: { currentBalance: new Prisma.Decimal(balance.toFixed(2)) },
  });

  return balance;
}

async function resolveInvoiceCustomer(
  tx: LedgerTx,
  invoice: {
    id: string;
    customerId: string | null;
    customerName: string;
    customerAddress: string | null;
  }
) {
  if (invoice.customerId) {
    return invoice.customerId;
  }

  const customerName = invoice.customerName.trim();
  if (!customerName) {
    throw new Error("Invoice customer is required before ledger posting");
  }

  const customerAddress = invoice.customerAddress?.trim() || null;
  const existing = await tx.customer.findFirst({
    where: {
      name: { equals: customerName, mode: "insensitive" },
      address: customerAddress,
    },
    select: { id: true },
  });

  const customer =
    existing ??
    (await tx.customer.create({
      data: { name: customerName, address: customerAddress },
      select: { id: true },
    }));

  await tx.invoice.update({
    where: { id: invoice.id },
    data: { customerId: customer.id },
  });

  return customer.id;
}

export async function createLedgerEntry(tx: LedgerTx, input: LedgerEntryInput) {
  const amount = toMoneyDecimal(input.amount);
  if (amount.lte(ZERO)) {
    throw new Error("Amount must be greater than zero");
  }

  const ledger = await ensureLedgerForCustomer(tx, input.customerId);
  const debitAmount = input.type === "DEBIT" ? amount : ZERO;
  const creditAmount = input.type === "CREDIT" ? amount : ZERO;

  if (input.sourceId) {
    const existing = await tx.ledgerEntry.findFirst({
      where: { sourceType: input.sourceType, sourceId: input.sourceId },
      select: { id: true },
    });

    if (existing) {
      return existing;
    }
  }

  const entry = await tx.ledgerEntry.create({
    data: {
      ledgerId: ledger.id,
      date: input.date,
      type: input.type,
      sourceType: input.sourceType,
      sourceId: input.sourceId ?? null,
      referenceNo: input.referenceNo?.trim() || null,
      description: input.description.trim(),
      debitAmount,
      creditAmount,
      runningBalance: ZERO,
      createdBy: input.createdBy?.trim() || null,
    },
    select: { id: true },
  });

  await recalculateLedgerBalances(tx, ledger.id);
  return entry;
}

export async function createInvoiceLedgerEntry(
  tx: LedgerTx,
  invoice: {
    id: string;
    invoiceNumber: number | null;
    date: Date;
    customerId: string | null;
    customerName: string;
    customerAddress: string | null;
    totalAmount: Prisma.Decimal;
  },
  createdBy?: string | null
) {
  const existing = await tx.ledgerEntry.findFirst({
    where: { sourceType: "INVOICE", sourceId: invoice.id },
    select: { id: true },
  });

  if (existing) {
    return existing;
  }

  const customerId = await resolveInvoiceCustomer(tx, invoice);
  const invoiceLabel = invoice.invoiceNumber ? `Invoice #${invoice.invoiceNumber}` : `Invoice ${invoice.id}`;

  return createLedgerEntry(tx, {
    customerId,
    date: invoice.date,
    type: "DEBIT",
    sourceType: "INVOICE",
    sourceId: invoice.id,
    referenceNo: invoice.invoiceNumber ? invoiceLabel : invoice.id,
    description: `${invoiceLabel} - ${invoice.customerName}`,
    amount: invoice.totalAmount,
    createdBy: createdBy || "system",
  });
}

export async function updateManualLedgerEntry(tx: LedgerTx, input: LedgerEntryUpdateInput) {
  const existing = await tx.ledgerEntry.findUnique({
    where: { id: input.entryId },
    select: { ledgerId: true, sourceType: true },
  });

  if (!existing) {
    throw new Error("Ledger entry not found");
  }

  if (existing.sourceType === "INVOICE") {
    throw new Error("Invoice ledger entries are controlled by invoice finalization");
  }

  const amount = toMoneyDecimal(input.amount);
  if (amount.lte(ZERO)) {
    throw new Error("Amount must be greater than zero");
  }

  await tx.ledgerEntry.update({
    where: { id: input.entryId },
    data: {
      date: input.date,
      type: input.type,
      sourceType: input.sourceType,
      referenceNo: input.referenceNo?.trim() || null,
      description: input.description.trim(),
      debitAmount: input.type === "DEBIT" ? amount : ZERO,
      creditAmount: input.type === "CREDIT" ? amount : ZERO,
    },
  });

  await recalculateLedgerBalances(tx, existing.ledgerId);
}

export async function deleteLedgerEntry(tx: LedgerTx, entryId: string) {
  const existing = await tx.ledgerEntry.findUnique({
    where: { id: entryId },
    select: { ledgerId: true, sourceType: true },
  });

  if (!existing) {
    throw new Error("Ledger entry not found");
  }

  if (existing.sourceType === "INVOICE") {
    throw new Error("Invoice ledger entries are controlled by invoice finalization");
  }

  await tx.ledgerEntry.delete({ where: { id: entryId } });
  await recalculateLedgerBalances(tx, existing.ledgerId);
}

export async function deleteInvoiceLedgerEntry(tx: LedgerTx, invoiceId: string) {
  const existing = await tx.ledgerEntry.findFirst({
    where: { sourceType: "INVOICE", sourceId: invoiceId },
    select: { id: true, ledgerId: true },
  });

  if (!existing) return;

  await tx.ledgerEntry.delete({ where: { id: existing.id } });
  await recalculateLedgerBalances(tx, existing.ledgerId);
}
