import { Prisma } from "@prisma/client";
import { subMonths } from "date-fns";
import { prisma } from "@/lib/prisma";

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

export async function getDashboardData() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = subMonths(monthStart, 1);

  const [
    // Invoice stats
    totalInvoices,
    draftInvoices,
    finalizedInvoices,
    voidedInvoices,
    invoiceTotals,
    lastMonthInvoiceTotals,
    // Challan stats
    totalChallans,
    finalizedChallans,
    // Customer stats
    totalCustomers,
    recentCustomers,
    // Ledger stats
    ledgerTotals,
    receivableTotals,
    customersWithBalance,
    recentLedgerEntries,
    topDueLedgers,
    // Stock stats
    totalStockItems,
    allStockData,
    monthlyConsumption,
    stockInMonth,
    stockOutMonth,
    // Recent activity sources
    recentInvoices,
    recentChallans,
    recentStockMovements,
    // Chart data
    monthlyInvoiceData,
    monthlyChallanData,
    // Top customers
    topCustomersByRevenue,
    // Category distribution
    categoryDistribution,
  ] = await Promise.all([
    // Invoice stats
    prisma.invoice.count(),
    prisma.invoice.count({ where: { status: "DRAFT" } }),
    prisma.invoice.count({ where: { status: "FINALIZED" } }),
    prisma.invoice.count({ where: { status: "VOIDED" } }),
    prisma.invoice.aggregate({
      where: { status: "FINALIZED" },
      _sum: { totalAmount: true, balanceAmount: true, advanceAmount: true },
    }),
    prisma.invoice.aggregate({
      where: { status: "FINALIZED", date: { gte: lastMonthStart, lt: monthStart } },
      _sum: { totalAmount: true },
    }),

    // Challan stats
    prisma.challan.count(),
    prisma.challan.count({ where: { status: "FINALIZED" } }),

    // Customer stats
    prisma.customer.count(),
    prisma.customer.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, phone: true, createdAt: true },
    }),

    // Ledger stats
    prisma.ledgerEntry.aggregate({
      _sum: { debitAmount: true, creditAmount: true },
    }),
    prisma.ledger.aggregate({
      where: { currentBalance: { gt: 0 } },
      _sum: { currentBalance: true },
    }),
    prisma.ledger.count({
      where: { currentBalance: { not: new Prisma.Decimal("0") } },
    }),
    prisma.ledgerEntry.findMany({
      take: 8,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: { ledger: { include: { customer: true } } },
    }),
    prisma.ledger.findMany({
      take: 5,
      where: { currentBalance: { gt: 0 } },
      orderBy: { currentBalance: "desc" },
      include: { customer: true },
    }),

    // Stock stats — single query loading all fields needed for inventory value, low stock, and out-of-stock
    prisma.stockItem.count(),
    prisma.stockItem.findMany({
      select: { id: true, materialName: true, balance: true, minimumStock: true, rate: true, unit: true },
    }),
    prisma.stockMovement.aggregate({
      where: {
        createdAt: { gte: monthStart },
        type: { in: ["CONSUMED", "INVOICE_DEDUCTION", "CHALLAN_DEDUCTION", "ADJUSTMENT_OUT"] },
      },
      _sum: { quantity: true },
    }),
    prisma.stockMovement.aggregate({
      where: {
        createdAt: { gte: monthStart },
        type: { in: ["RECEIVED", "RETURNED", "ADJUSTMENT_IN"] },
      },
      _sum: { quantity: true },
    }),
    prisma.stockMovement.aggregate({
      where: {
        createdAt: { gte: monthStart },
        type: { in: ["CONSUMED", "INVOICE_DEDUCTION", "CHALLAN_DEDUCTION", "ADJUSTMENT_OUT"] },
      },
      _sum: { quantity: true },
    }),

    // Recent activity
    prisma.invoice.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        invoiceNumber: true,
        customerName: true,
        totalAmount: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.challan.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        challanNumber: true,
        customerName: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.stockMovement.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        stockItem: { select: { materialName: true, unit: true } },
      },
    }),

    // Chart data - monthly invoice totals (6 months)
    Promise.all(
      Array.from({ length: 6 }, (_, i) => {
        const start = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
        const end = new Date(now.getFullYear(), now.getMonth() - (5 - i) + 1, 1);
        return prisma.invoice.aggregate({
          where: { status: "FINALIZED", date: { gte: start, lt: end } },
          _sum: { totalAmount: true },
          _count: true,
        }).then((result) => ({
          key: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`,
          label: start.toLocaleDateString("en-US", { month: "short" }),
          total: result._sum.totalAmount ?? new Prisma.Decimal("0"),
          count: result._count,
        }));
      })
    ),
    // Monthly challan counts (6 months)
    Promise.all(
      Array.from({ length: 6 }, (_, i) => {
        const start = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
        const end = new Date(now.getFullYear(), now.getMonth() - (5 - i) + 1, 1);
        return prisma.challan.count({
          where: { status: "FINALIZED", date: { gte: start, lt: end } },
        }).then((count) => ({
          key: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`,
          label: start.toLocaleDateString("en-US", { month: "short" }),
          count,
        }));
      })
    ),

    // Top customers by revenue
    prisma.invoice.groupBy({
      by: ["customerName"],
      where: { status: "FINALIZED" },
      _sum: { totalAmount: true },
      _count: true,
      orderBy: { _sum: { totalAmount: "desc" } },
      take: 5,
    }),

    // Category distribution
    prisma.stockCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { items: true } },
        items: { select: { balance: true, rate: true } },
      },
    }),
  ]);

  // Derive stock stats from single query result
  const inventoryValue = allStockData.reduce(
    (sum, item) => sum.plus(item.balance.mul(item.rate)),
    new Prisma.Decimal("0")
  );
  const lowStockItems = allStockData
    .filter((item) => item.balance.gt(0) && item.balance.lte(item.minimumStock))
    .sort((a, b) => a.balance.minus(b.balance).toNumber())
    .slice(0, 10);
  const outOfStockItems = allStockData
    .filter((item) => item.balance.lte(0))
    .slice(0, 10);
  const lowStockCount = allStockData.filter(
    (item) => item.balance.gt(0) && item.balance.lte(item.minimumStock)
  ).length;

  // Compute category distribution with values
  const categories = categoryDistribution.map((cat) => ({
    id: cat.id,
    name: cat.name,
    count: cat._count.items,
    value: cat.items.reduce((sum, item) => sum.plus(item.balance.mul(item.rate)), new Prisma.Decimal("0")),
  }));

  // Build unified activity feed
  const activities: Array<{
    type: "INVOICE" | "CHALLAN" | "STOCK";
    action: string;
    description: string;
    customer?: string;
    documentNo?: string;
    amount?: Prisma.Decimal;
    date: Date;
    link: string;
  }> = [];

  for (const inv of recentInvoices) {
    activities.push({
      type: "INVOICE",
      action: inv.status === "FINALIZED" ? "Invoice Finalized" : inv.status === "VOIDED" ? "Invoice Voided" : "Invoice Draft Created",
      description: `Invoice #${inv.invoiceNumber ?? "Draft"}`,
      customer: inv.customerName,
      documentNo: inv.invoiceNumber ? `#${inv.invoiceNumber}` : undefined,
      amount: inv.totalAmount,
      date: inv.createdAt,
      link: `/invoices/${inv.id}`,
    });
  }

  for (const ch of recentChallans) {
    activities.push({
      type: "CHALLAN",
      action: ch.status === "FINALIZED" ? "Challan Finalized" : "Challan Draft Created",
      description: `Challan #${ch.challanNumber ?? "Draft"}`,
      customer: ch.customerName,
      documentNo: ch.challanNumber ? `#${ch.challanNumber}` : undefined,
      date: ch.createdAt,
      link: `/challans/${ch.id}`,
    });
  }

  for (const mv of recentStockMovements) {
    const actionMap: Record<string, string> = {
      RECEIVED: "Stock Received",
      CONSUMED: "Stock Consumed",
      RETURNED: "Stock Returned",
      ADJUSTMENT_IN: "Stock Adjusted (In)",
      ADJUSTMENT_OUT: "Stock Adjusted (Out)",
      INVOICE_DEDUCTION: "Stock Deducted (Invoice)",
      CHALLAN_DEDUCTION: "Stock Deducted (Challan)",
      RESTORE: "Stock Restored",
    };
    activities.push({
      type: "STOCK",
      action: actionMap[mv.type] ?? "Stock Updated",
      description: `${mv.stockItem.materialName} - ${mv.quantity} ${mv.stockItem.unit}`,
      date: mv.createdAt,
      link: `/stock/${mv.stockItemId}`,
    });
  }

  activities.sort((a, b) => b.date.getTime() - a.date.getTime());

  // Compute monthly revenue change
  const currentMonthRevenue = invoiceTotals._sum.totalAmount ?? new Prisma.Decimal("0");
  const lastMonthRevenue = lastMonthInvoiceTotals._sum.totalAmount ?? new Prisma.Decimal("0");
  const revenueChange = lastMonthRevenue.greaterThan(0)
    ? currentMonthRevenue.minus(lastMonthRevenue).div(lastMonthRevenue).mul(100).toDecimalPlaces(1)
    : null;

  // Build monthly chart data
  const monthlySalesChart = monthlyInvoiceData.map((m, i) => ({
    ...m,
    challanCount: monthlyChallanData[i]?.count ?? 0,
  }));

  return {
    // Invoice stats
    totalInvoices,
    draftInvoices,
    finalizedInvoices,
    voidedInvoices,
    totalRevenue: invoiceTotals._sum.totalAmount ?? new Prisma.Decimal("0"),
    pendingPayments: invoiceTotals._sum.balanceAmount ?? new Prisma.Decimal("0"),
    totalAdvance: invoiceTotals._sum.advanceAmount ?? new Prisma.Decimal("0"),
    revenueChange,

    // Challan stats
    totalChallans,
    finalizedChallans,

    // Customer stats
    totalCustomers,
    recentCustomers,

    // Ledger stats
    totalDebit: ledgerTotals._sum.debitAmount ?? new Prisma.Decimal("0"),
    totalCredit: ledgerTotals._sum.creditAmount ?? new Prisma.Decimal("0"),
    totalReceivable: receivableTotals._sum.currentBalance ?? new Prisma.Decimal("0"),
    customersWithBalance,
    recentLedgerEntries,
    topDueLedgers,

    // Stock stats
    totalStockItems,
    lowStockCount,
    outOfStockCount: outOfStockItems.length,
    lowStockItems,
    outOfStockItems,
    inventoryValue,
    monthlyConsumption: monthlyConsumption._sum.quantity ?? new Prisma.Decimal("0"),
    stockInMonth: stockInMonth._sum.quantity ?? new Prisma.Decimal("0"),
    stockOutMonth: stockOutMonth._sum.quantity ?? new Prisma.Decimal("0"),

    // Activity feed
    activities: activities.slice(0, 10),

    // Charts
    monthlySalesChart,
    categoryDistribution: categories,

    // Top customers
    topCustomersByRevenue,

    // Meta
    now,
  };
}
