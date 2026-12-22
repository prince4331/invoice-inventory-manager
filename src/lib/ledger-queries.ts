import { Prisma, type LedgerEntryType, type LedgerSourceType } from "@prisma/client";
import { endOfDay, startOfDay } from "date-fns";
import { prisma } from "@/lib/prisma";
import { ledgerFilterSchema } from "@/lib/ledger-validators";

export type LedgerFilters = {
  q?: string;
  from?: string;
  to?: string;
  type?: "ALL" | LedgerEntryType;
  source?: "ALL" | LedgerSourceType;
  page: number;
};

export const LEDGER_PAGE_SIZE = 50;

export function normalizeLedgerFilters(input: Record<string, string | string[] | undefined>): LedgerFilters {
  const parsed = ledgerFilterSchema.safeParse(input);
  const data = parsed.success ? parsed.data : {};

  return {
    q: typeof data.q === "string" ? data.q.trim() : undefined,
    from: data.from || undefined,
    to: data.to || undefined,
    type: data.type || "ALL",
    source: data.source || "ALL",
    page: data.page || 1,
  };
}

export function buildLedgerEntryWhere(ledgerId: string, filters: LedgerFilters): Prisma.LedgerEntryWhereInput {
  const where: Prisma.LedgerEntryWhereInput = { ledgerId };

  if (filters.q) {
    where.OR = [
      { referenceNo: { contains: filters.q, mode: "insensitive" } },
      { description: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  if (filters.type && filters.type !== "ALL") {
    where.type = filters.type;
  }

  if (filters.source && filters.source !== "ALL") {
    where.sourceType = filters.source;
  }

  if (filters.from || filters.to) {
    where.date = {};
    if (filters.from) where.date.gte = startOfDay(new Date(`${filters.from}T00:00:00`));
    if (filters.to) where.date.lte = endOfDay(new Date(`${filters.to}T00:00:00`));
  }

  return where;
}

export async function getLedgerDetailData(
  customerId: string,
  filters: LedgerFilters,
  options: { paginate?: boolean; pageSize?: number } = {}
) {
  const pageSize = options.pageSize || LEDGER_PAGE_SIZE;
  const paginate = options.paginate ?? true;

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: { ledger: true },
  });

  if (!customer) return null;

  if (!customer.ledger) {
    return {
      customer,
      ledger: null,
      entries: [],
      totalCount: 0,
      totalPages: 1,
      totalDebit: new Prisma.Decimal("0"),
      totalCredit: new Prisma.Decimal("0"),
      finalBalance: new Prisma.Decimal("0"),
    };
  }

  const where = buildLedgerEntryWhere(customer.ledger.id, filters);
  const orderBy: Prisma.LedgerEntryOrderByWithRelationInput[] = [
    { date: "asc" },
    { createdAt: "asc" },
    { id: "asc" },
  ];

  const [entries, totalCount, totals, lastFilteredEntry] = await Promise.all([
    prisma.ledgerEntry.findMany({
      where,
      orderBy,
      ...(paginate ? { skip: (filters.page - 1) * pageSize, take: pageSize } : {}),
    }),
    prisma.ledgerEntry.count({ where }),
    prisma.ledgerEntry.aggregate({
      where,
      _sum: { debitAmount: true, creditAmount: true },
    }),
    prisma.ledgerEntry.findFirst({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      select: { runningBalance: true },
    }),
  ]);

  return {
    customer,
    ledger: customer.ledger,
    entries,
    totalCount,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    totalDebit: totals._sum.debitAmount ?? new Prisma.Decimal("0"),
    totalCredit: totals._sum.creditAmount ?? new Prisma.Decimal("0"),
    finalBalance: lastFilteredEntry?.runningBalance ?? new Prisma.Decimal("0"),
  };
}
