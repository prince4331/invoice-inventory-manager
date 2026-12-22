import { Prisma, type StockItem } from "@prisma/client";
import { subDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { stockStatus } from "@/lib/stock-service";

export const STOCK_PAGE_SIZE = 25;

export type StockFilters = {
  category?: string;
  q?: string;
  status?: "ALL" | "LOW" | "OUT" | "IN";
  sort?: "materialName" | "balance" | "updatedAt" | "totalValue";
  page: number;
};

export function normalizeStockFilters(input: Record<string, string | string[] | undefined>): StockFilters {
  const value = (key: string) => {
    const raw = input[key];
    return Array.isArray(raw) ? raw[0] : raw;
  };
  const status = value("status");
  const sort = value("sort");
  return {
    category: value("category") || undefined,
    q: value("q")?.trim() || undefined,
    status: status === "LOW" || status === "OUT" || status === "IN" ? status : "ALL",
    sort: sort === "balance" || sort === "updatedAt" || sort === "totalValue" ? sort : "materialName",
    page: Math.max(1, Number(value("page") || 1) || 1),
  };
}

export function itemTotalValue(item: Pick<StockItem, "balance" | "rate">) {
  return item.balance.mul(item.rate);
}

export function stockStatusLabel(item: Pick<StockItem, "balance" | "minimumStock">) {
  return stockStatus(item.balance, item.minimumStock);
}

function buildStockWhereClause(
  filters: StockFilters,
  selectedCategory: { id: string } | undefined,
): Prisma.StockItemWhereInput {
  const conditions: Prisma.StockItemWhereInput[] = [];

  if (selectedCategory) {
    conditions.push({ categoryId: selectedCategory.id });
  }

  if (filters.q) {
    conditions.push({
      OR: [
        { materialName: { contains: filters.q, mode: "insensitive" } },
        { itemCode: { contains: filters.q, mode: "insensitive" } },
        { origin: { contains: filters.q, mode: "insensitive" } },
        { supplier: { contains: filters.q, mode: "insensitive" } },
      ],
    });
  }

  if (filters.status === "OUT") {
    conditions.push({ balance: { lte: 0 } });
  }
  // Note: LOW and IN status filters require comparing balance to minimumStock,
  // which Prisma doesn't support directly (field-to-field). These are handled
  // in JavaScript after fetching from the database.

  return conditions.length > 0 ? { AND: conditions } : {};
}

export async function getStockDashboardData(filters: StockFilters) {
  const [categories, settings] = await Promise.all([
    prisma.stockCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.stockSettings.upsert({ where: { id: 1 }, update: {}, create: {} }),
  ]);

  const selectedCategory = categories.find((category) => category.slug === filters.category) || categories[0];

  // Build database-level where clause for category, search, and OUT status filtering
  const whereClause = buildStockWhereClause(filters, selectedCategory);

  // Build database-level orderBy
  const needsJsStatusFilter = filters.status === "LOW" || filters.status === "IN";
  const needsJsSort = filters.sort === "totalValue";
  const orderBy: Prisma.StockItemOrderByWithRelationInput =
    filters.sort === "balance" ? { balance: "desc" }
    : filters.sort === "updatedAt" ? { updatedAt: "desc" }
    : { materialName: "asc" };

  // For LOW/IN status or totalValue sort, fetch category+search filtered items from DB,
  // then filter/sort/paginate in JS. For other cases, use DB-level pagination.
  let items: Awaited<ReturnType<typeof prisma.stockItem.findMany>>;
  let filteredCount: number;

  if (needsJsStatusFilter || needsJsSort) {
    const dbFiltered = await prisma.stockItem.findMany({
      where: whereClause,
      include: { category: true },
      orderBy: needsJsSort ? undefined : orderBy,
    });

    // Apply status filtering in JS (requires comparing balance to minimumStock)
    let statusFiltered = dbFiltered;
    if (filters.status === "LOW") {
      statusFiltered = dbFiltered.filter((item) => stockStatusLabel(item) === "LOW_STOCK");
    } else if (filters.status === "IN") {
      statusFiltered = dbFiltered.filter((item) => stockStatusLabel(item) === "IN_STOCK");
    }

    // Apply JS-level sorting for totalValue
    const sorted = needsJsSort
      ? [...statusFiltered].sort((a, b) => Number(itemTotalValue(b).minus(itemTotalValue(a))))
      : statusFiltered;

    filteredCount = sorted.length;
    items = sorted.slice((filters.page - 1) * STOCK_PAGE_SIZE, filters.page * STOCK_PAGE_SIZE);
  } else {
    [items, filteredCount] = await Promise.all([
      prisma.stockItem.findMany({
        where: whereClause,
        include: { category: true },
        orderBy,
        skip: (filters.page - 1) * STOCK_PAGE_SIZE,
        take: STOCK_PAGE_SIZE,
      }),
      prisma.stockItem.count({ where: whereClause }),
    ]);
  }

  // Load all items for global stats (category distribution, fast/unused/most-used, etc.)
  const allItems = await prisma.stockItem.findMany({ include: { category: true }, orderBy: { materialName: "asc" } });

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const ninetyDaysAgo = subDays(now, 90);
  const sevenDaysAgo = subDays(now, 7);

  const [recentMovements, monthlyConsumption, stockInMonth, stockOutMonth, chartMovements] = await Promise.all([
    prisma.stockMovement.findMany({ take: 10, orderBy: { createdAt: "desc" }, include: { stockItem: { include: { category: true } } } }),
    prisma.stockMovement.aggregate({ where: { createdAt: { gte: monthStart }, type: { in: ["CONSUMED", "INVOICE_DEDUCTION", "CHALLAN_DEDUCTION", "ADJUSTMENT_OUT"] } }, _sum: { quantity: true } }),
    prisma.stockMovement.aggregate({ where: { createdAt: { gte: monthStart }, type: { in: ["RECEIVED", "RETURNED", "ADJUSTMENT_IN"] } }, _sum: { quantity: true } }),
    prisma.stockMovement.aggregate({ where: { createdAt: { gte: monthStart }, type: { in: ["CONSUMED", "INVOICE_DEDUCTION", "CHALLAN_DEDUCTION", "ADJUSTMENT_OUT"] } }, _sum: { quantity: true } }),
    prisma.stockMovement.findMany({
      where: { createdAt: { gte: sixMonthsAgo } },
      select: { createdAt: true, type: true, quantity: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const totalValue = allItems.reduce((sum, item) => sum.plus(itemTotalValue(item)), new Prisma.Decimal("0"));
  const lowItems = allItems.filter((item) => stockStatusLabel(item) === "LOW_STOCK");
  const outItems = allItems.filter((item) => stockStatusLabel(item) === "OUT_OF_STOCK");
  const unusedItems = allItems.filter((item) => item.updatedAt < ninetyDaysAgo);
  const fastItems = allItems.filter((item) => item.consumption.gt(0) && item.updatedAt >= sevenDaysAgo).slice(0, 5);

  const categoryDistribution = categories.map((category) => {
    const categoryItems = allItems.filter((item) => item.categoryId === category.id);
    return {
      id: category.id,
      name: category.name,
      count: categoryItems.length,
      value: categoryItems.reduce((sum, item) => sum.plus(itemTotalValue(item)), new Prisma.Decimal("0")),
    };
  });

  const mostUsed = [...allItems].sort((a, b) => Number(b.consumption.minus(a.consumption))).slice(0, 5);
  const recentlyUpdated = [...allItems].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 6);
  const monthlyUsage = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const label = date.toLocaleDateString("en-US", { month: "short" });
    const monthMovements = chartMovements.filter((movement) => `${movement.createdAt.getFullYear()}-${String(movement.createdAt.getMonth() + 1).padStart(2, "0")}` === key);
    const inQty = monthMovements
      .filter((movement) => ["RECEIVED", "RETURNED", "ADJUSTMENT_IN"].includes(movement.type))
      .reduce((sum, movement) => sum.plus(movement.quantity), new Prisma.Decimal("0"));
    const outQty = monthMovements
      .filter((movement) => ["CONSUMED", "INVOICE_DEDUCTION", "CHALLAN_DEDUCTION", "ADJUSTMENT_OUT"].includes(movement.type))
      .reduce((sum, movement) => sum.plus(movement.quantity), new Prisma.Decimal("0"));
    return { key, label, inQty, outQty };
  });

  return {
    categories,
    selectedCategory,
    settings,
    items,
    totalCount: filteredCount,
    totalPages: Math.max(1, Math.ceil(filteredCount / STOCK_PAGE_SIZE)),
    stats: {
      totalItems: allItems.length,
      lowCount: lowItems.length,
      outCount: outItems.length,
      inventoryValue: totalValue,
      monthlyConsumption: monthlyConsumption._sum.quantity || new Prisma.Decimal("0"),
      stockInMonth: stockInMonth._sum.quantity || new Prisma.Decimal("0"),
      stockOutMonth: stockOutMonth._sum.quantity || new Prisma.Decimal("0"),
    },
    lowItems: lowItems.slice(0, 8),
    outItems: outItems.slice(0, 8),
    fastItems,
    unusedItems: unusedItems.slice(0, 5),
    mostUsed,
    recentlyUpdated,
    recentMovements,
    categoryDistribution,
    monthlyUsage,
  };
}

export async function getStockItemDetail(stockItemId: string) {
  return prisma.stockItem.findUnique({
    where: { id: stockItemId },
    include: {
      category: true,
      movements: { orderBy: { createdAt: "desc" }, take: 100 },
    },
  });
}